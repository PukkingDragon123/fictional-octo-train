"""Pill bottle: sleeping_pills (see fam_pills.py)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fam_pills import build
build('sleeping_pills', 0x4a5a9a, 0xf2f2ee, 0x3a2a7a, 0x3a2a7a, glow=False)
