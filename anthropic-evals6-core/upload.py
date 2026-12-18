# -*- coding: utf-8 -*-
"""创建并部署 laowang-ai-xbb/anthropic-evals6-illustrated-zh。

使用本机 git credential 获取 GitHub token；Contents API 自动处理已存在文件的 sha。
完成上传后设置仓库简介、topics 与 GitHub Pages。不会输出 token。
"""
import base64
import http.client
import json
import os
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request


def gh_token():
    out = subprocess.run(
        ["git", "credential", "fill"],
        input="protocol=https\nhost=github.com\n\n", capture_output=True, text=True,
        check=True, timeout=15
    ).stdout
    for line in out.splitlines():
        if line.startswith("password="):
            return line.split("=", 1)[1]
    raise RuntimeError("no github token via credential fill")


TOKEN = gh_token()
REPO = "laowang-ai-xbb/anthropic-evals6-illustrated-zh"
REPO_API = "https://api.github.com/repos/" + REPO
API = REPO_API + "/contents"
WS = os.path.dirname(os.path.abspath(__file__))
DESCRIPTION = ("Anthropic 教你评测新模型｜官方文章 How to evaluate new models 中文零基础图解教程："
               "六团队实战（Optiver、Rogo、Deloitte、Walleye Capital、Factory、Box）重组为 14 课，"
               "28 张双端图解、48 条术语、82 道自测，单文件 HTML 离线可读。")
HOMEPAGE = "https://laowang-ai-xbb.github.io/anthropic-evals6-illustrated-zh/"
TOPICS = [
    "anthropic", "claude", "evals", "llm-evals", "model-evaluation", "benchmark",
    "effort-levels", "ai-quality", "llm", "visual-guide", "chinese", "education",
    "tutorial", "llm-testing", "ai-agents", "optiver", "deloitte", "box",
]


def _decode(raw):
    text = raw.decode("utf-8", errors="replace")
    if not text:
        return {}
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"message": text[:500]}


def api(url, method="GET", data=None):
    body = json.dumps(data, ensure_ascii=False).encode("utf-8") if data is not None else None
    for attempt in range(3):
        req = urllib.request.Request(url, data=body, method=method)
        req.add_header("Authorization", "token " + TOKEN)
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("User-Agent", "WorkBuddy-Evals-Deploy")
        req.add_header("X-GitHub-Api-Version", "2022-11-28")
        if data is not None:
            req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=60) as response:
                return response.status, _decode(response.read())
        except urllib.error.HTTPError as exc:
            return exc.code, _decode(exc.read())
        except (http.client.IncompleteRead, ConnectionError, TimeoutError,
                urllib.error.URLError) as exc:
            if attempt == 2:
                return 502, {"message": "network retries exhausted: %s" % exc}
            time.sleep(1 + attempt)
    return 502, {"message": "network retries exhausted"}


def ensure_repo():
    status, response = api(REPO_API)
    if status == 200:
        print("REPO exists:", REPO)
        return
    if status != 404:
        raise RuntimeError("repo lookup failed: %s %s" % (status, response))
    status, response = api("https://api.github.com/user/repos", "POST", {
        "name": "anthropic-evals6-illustrated-zh",
        "description": DESCRIPTION,
        "homepage": HOMEPAGE,
        "private": False,
        "has_issues": True,
        "has_wiki": False,
        "auto_init": True,
        "default_branch": "main",
    })
    if status == 422 and "already exists" in json.dumps(response):
        chk, _ = api(REPO_API)
        if chk == 200:
            print("REPO exists (race):", REPO)
            return
    if status != 201:
        raise RuntimeError("repo create failed: %s %s" % (status, response))
    print("REPO created:", response.get("html_url", REPO))


def upload(local, remote, message):
    remote_q = urllib.parse.quote(remote)
    with open(os.path.join(WS, local), "rb") as file:
        content = base64.b64encode(file.read()).decode("ascii")
    status, response = 502, {"message": "no attempt"}
    for attempt in range(6):
        sha = None
        cur_status, current = api(API + "/" + remote_q)
        if cur_status == 200:
            sha = current.get("sha")
        data = {"message": message, "content": content, "branch": "main"}
        if sha:
            data["sha"] = sha
        status, response = api(API + "/" + remote_q, "PUT", data)
        if status in (200, 201):
            print("OK  [%s] %s" % (status, remote), flush=True)
            return status, remote
        msg = response.get("message", "") if isinstance(response, dict) else str(response)
        if (status == 422 and "sha" in msg) or status >= 500:
            time.sleep(1 + attempt)
            continue
        break
    print("ERR [%s] %s" % (status, remote), flush=True)
    print("   ", json.dumps(response, ensure_ascii=False)[:400], flush=True)
    return status, remote


def configure_repo():
    status, response = api(REPO_API, "PATCH", {
        "description": DESCRIPTION, "homepage": HOMEPAGE, "has_wiki": False,
    })
    print("REPO metadata:", status, flush=True)
    status, response = api(REPO_API + "/topics", "PUT", {"names": TOPICS})
    print("TOPICS:", status, len(TOPICS), flush=True)
    status, response = api(REPO_API + "/pages", "POST", {
        "source": {"branch": "main", "path": "/"},
    })
    if status == 409:
        status, response = api(REPO_API + "/pages", "PUT", {
            "source": {"branch": "main", "path": "/"},
        })
    if status not in (200, 201, 204, 409):
        raise RuntimeError("pages setup failed: %s %s" % (status, response))
    print("PAGES:", status, HOMEPAGE, flush=True)


if __name__ == "__main__":
    ensure_repo()
    jobs = [
        ("../Anthropic六团队评测-零基础图解教程.html", "Anthropic六团队评测-零基础图解教程.html", "docs: 完整版 HTML"),
        ("../Anthropic六团队评测-零基础图解教程.html", "index.html", "docs: GitHub Pages 入口"),
        ("../Anthropic六团队评测-小红书小工具.zip", "Anthropic六团队评测-小红书小工具.zip", "docs: 小红书小工具 zip"),
        ("Anthropic评测-icon与封面.zip", "Anthropic评测-icon与封面.zip", "docs: 图标封面 zip"),
        ("repo_readme.md", "README.md", "docs: README"),
        ("llms.txt", "llms.txt", "docs: llms.txt AI 爬虫索引"),
        ("../deploy-stage/LICENSE", "LICENSE", "chore: MIT license"),
        ("../anthropic-evals6-minitool/index.html", "anthropic-evals6-minitool/index.html", "chore: 小工具入口"),
        ("../anthropic-evals6-minitool/app.js", "anthropic-evals6-minitool/app.js", "chore: 小工具脚本"),
        ("../anthropic-evals6-minitool/avatar.png", "anthropic-evals6-minitool/avatar.png", "chore: 小工具头像"),
        ("build.py", "anthropic-evals6-core/build.py", "chore: 生成工程 build"),
        ("content.py", "anthropic-evals6-core/content.py", "chore: 生成工程 content"),
        ("lessons.py", "anthropic-evals6-core/lessons.py", "chore: 14 课正文"),
        ("extra_bank.py", "anthropic-evals6-core/extra_bank.py", "chore: 题库 51 题"),
        ("mobile_figs.py", "anthropic-evals6-core/mobile_figs.py", "chore: 移动图解"),
        ("ghpath.py", "anthropic-evals6-core/ghpath.py", "chore: GitHub mark 渲染器"),
        ("gh-mark-official.png", "anthropic-evals6-core/gh-mark-official.png", "chore: 官方 GitHub mark 缓存"),
        ("make_assets.py", "anthropic-evals6-core/make_assets.py", "chore: 图标封面生成入口"),
        ("make_anthropic_assets.py", "anthropic-evals6-core/make_anthropic_assets.py", "chore: Anthropic 视觉生成器"),
        ("pack.py", "anthropic-evals6-core/pack.py", "chore: 打包脚本"),
        ("verify.cjs", "anthropic-evals6-core/verify.cjs", "chore: 回归测试"),
        ("upload.py", "anthropic-evals6-core/upload.py", "chore: 上传器"),
        ("evals6-source.md", "anthropic-evals6-core/evals6-source.md", "docs: 官方原文备份"),
        ("digest.md", "anthropic-evals6-core/digest.md", "docs: 中文内容 digest"),
        ("图标-Anthropic评测-星芒-深色.png", "assets/icon-anthropic-evals-dark.png", "docs: 星芒图标深色版"),
        ("图标-Anthropic评测-星芒-米白.png", "assets/icon-anthropic-evals-light.png", "docs: 星芒图标米白版"),
        ("封面-Anthropic评测-A-六团队.png", "assets/cover-anthropic-evals-a.png", "docs: 封面六团队版"),
        ("封面-Anthropic评测-B-零基础.png", "assets/cover-anthropic-evals-b.png", "docs: 封面零基础版"),
    ]
    failures = []
    for local, remote, message in jobs:
        status, name = upload(local, remote, message)
        if status not in (200, 201):
            failures.append((name, status))
    if failures:
        raise RuntimeError("upload failures: %s" % failures)
    configure_repo()
    print("done:", len(jobs), "files", flush=True)
