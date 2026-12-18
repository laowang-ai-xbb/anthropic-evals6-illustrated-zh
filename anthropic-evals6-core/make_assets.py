# -*- coding: utf-8 -*-
"""兼容入口：调用共享的 Anthropic 图标/封面生成器。"""
import os, runpy, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
sys.argv = [sys.argv[0]]
runpy.run_path(os.path.join(ROOT, 'make_anthropic_assets.py'), run_name='__main__')
