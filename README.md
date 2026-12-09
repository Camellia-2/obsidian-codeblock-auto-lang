<p align="center"><img src="icon.png" width="96" height="96" alt="Obsidian Codeblock Auto Lang"></p>

# Obsidian Codeblock Auto Lang

An Obsidian plugin that **auto-detects the language of unlabeled code blocks** and fills in the fence tag
(`shell`, `python`, `c`, `json`, `yaml`, `html`, `bat`, …).

Plain JavaScript — no build step, no network access, everything runs locally.

- Author: **Camellia**
- License: MIT
- Version: 1.0.2
- Unofficial community plugin — not affiliated with or endorsed by Obsidian

> 中文说明见下方 [中文](#中文说明)。

---

## Features

- Scans a note and tags every fenced code block that has no language
- Tuned for **short snippets**: one-liners like `sudo apt install -y nginx`, `iptables -I INPUT ...`,
  `ufw allow 22`, `dir /s /b`, `netsh advfirewall ...` are recognized too
- 32 languages supported (see list below)
- UI is **bilingual**: follows the Obsidian interface language automatically (Chinese → 中文, anything else → English), and can be forced in settings
- Every action is undoable; blocks that already have a tag are never touched

## Installation

**Manual**

1. Download `codeblock-auto-lang-1.0.2.zip` from the [latest release](../../releases) and unzip it
2. Move the unzipped folder `codeblock-auto-lang` into your vault at `.obsidian/plugins/`
   — **keep the folder name exactly `codeblock-auto-lang`**, the folder name must match the plugin id or Obsidian will not load it
3. Fully quit Obsidian (including the tray icon) and open it again
4. Settings → Community plugins → Installed plugins → enable **Obsidian Codeblock Auto Lang**

**BRAT**

Install [BRAT](https://github.com/TfTHacker/obsidian42-brat), then "Add Beta Plugin" with this repository URL.

## Commands

| Command | What it does |
| --- | --- |
| Detect code block languages in current note | Scan the current note and tag unlabeled blocks (bind this to a shortcut) |
| Detect code block languages in the entire vault | Batch scan the whole vault (asks for confirmation) |
| Wrap selection as a code block (auto-detect language) | Detect the language of the selected text and wrap it |
| Detect code blocks inside the selection | Only process the selected region |
| Undo last detection | Revert the last change (keeps the last 20 records) |

Bind a shortcut: Settings → Hotkeys → search for the command → click `+`.

## Supported languages (32)

`shell` `python` `c` `cpp` `javascript` `typescript` `json` `yaml` `html` `xml` `css` `sql`
`php` `ruby` `go` `rust` `java` `kotlin` `swift` `lua` `perl` `powershell` `bat`
`dockerfile` `ini` `toml` `makefile` `markdown` `assembly` `matlab` `r` `nginx`

## How it decides

Each language has a set of feature rules (keywords, structure, indentation, comment style, first word of
each line, …) that produce a score. The highest score wins:

- best score ≥ threshold (default 50) → tag it
- best score and runner-up too close → treated as "unclear", left untouched (can be changed to a default language)
- best score < threshold → left untouched

Short content gets extra weight: a one or two line terminal command whose first word is a known command is
tagged as `shell`; Windows `netsh`, `ipconfig`, `dir /s` are tagged as `bat`.

## Settings

- Interface language (auto / 中文 / English)
- Confidence threshold (20–95)
- When the language is unclear (leave unlabeled / use a default language)
- Tag for Windows commands (`bat` / `cmd` / `powershell` / `text`)
- Detect on save (off by default — it rewrites notes automatically)
- Enable only some languages
- Excluded folders
- Scan the whole vault / Undo last detection / Clear undo history

## Notes

- Back up the vault before a full-vault scan
- Detection is rule-based scoring, not 100% accurate; mistaken tags can simply be edited manually,
  existing tags are never overwritten
- Do not enable this together with similar plugins (e.g. `CodeBlock Language Detector`) — they would fight over the same blocks

## Repository layout

```
codeblock-auto-lang/
├── main.js          # all plugin logic (plain JS, includes the detection engine)
├── manifest.json
├── styles.css
├── versions.json
├── README.md
├── LICENSE          # MIT
└── .gitignore
```

## Contributing

The detection rules live in the `LANGS` array inside `main.js`: one function per language returning a
score. Adding keywords or adjusting weights is straightforward — PRs welcome.

---

## 中文说明

自动识别笔记里**没写语言**的代码块，补上 `shell` / `python` / `c` 等标记。纯 JavaScript，无需编译、不联网。

**安装**：在 [Releases](../../releases) 下载 `codeblock-auto-lang-1.0.2.zip` 并解压，把解出的 `codeblock-auto-lang`
文件夹放进笔记库的 `.obsidian/plugins/` 下（**文件夹名必须原样叫 `codeblock-auto-lang`，改名后 Obsidian 认不出来**），
完全退出 Obsidian 后重新打开，再到 设置 → 第三方插件 → 已安装插件 里启用。

**用法**：按快捷键执行「识别当前笔记的代码块语言」，就会扫描当前笔记并补标记；
另有「识别整个库」「把选中内容包成代码块」「识别选中范围内的代码块」「撤销上一次识别」四条命令。

**界面语言**：默认跟随 Obsidian（中文界面显示中文，其他显示英文），也可以在设置里手动选「中文 / English」。

**设置项**：置信度阈值、拿不准时怎么办、Windows 命令的标签、保存时自动识别（默认关）、
只启用部分语言、排除文件夹、扫描整个库、撤销记录。

**注意**：批量扫描前先备份库；规则打分不是 100% 准确，标错了手动改即可，已有标签不会被覆盖；
不要和 `CodeBlock Language Detector` 之类同类插件同时启用。

MIT © 2026 Camellia
