#!/bin/bash

# ═══════════════════════════════════════════════════════════════════════════
# Ghost Browser - Setup Git Hooks
# 
# Run this after cloning to enable code quality checks.
# ═══════════════════════════════════════════════════════════════════════════

set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
NC='\033[0m'
BOLD='\033[1m'

echo ""
echo -e "${CYAN}${BOLD}👻 Setting up Ghost Browser Git Hooks${NC}"
echo ""

# Get script directory and project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_ROOT"

# Make hooks executable
chmod +x .githooks/*

# Configure git to use custom hooks
git config core.hooksPath .githooks

echo -e "${GREEN}✓${NC} Git hooks installed successfully!"
echo ""
echo "  The following hooks are now active:"
echo "    • pre-commit  - TypeScript check, debug code, secrets"
echo "    • pre-push    - Full build check, no broken code"
echo "    • commit-msg  - Conventional commit format"
echo ""
echo "  To bypass a hook (not recommended):"
echo "    git commit --no-verify"
echo "    git push --no-verify"
echo ""

