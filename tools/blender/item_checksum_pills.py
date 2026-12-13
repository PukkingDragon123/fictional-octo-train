"""Pill bottle: checksum_pills (see fam_pills.py)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fam_pills import build
build('checksum_pills', 0x24203a, 0x4ad8e8, 0x24203a, 0x4ad8e8, glow=True)
