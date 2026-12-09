"use strict";

/*
 * 代码块语言自动识别 (codeblock-auto-lang)
 * 纯 JavaScript 实现，无需编译。放入 .obsidian/plugins/codeblock-auto-lang/ 即可使用。
 */

const { Plugin, PluginSettingTab, Setting, Notice, Modal, MarkdownView, TFile } = require("obsidian");

/* ============================ 默认设置 ============================ */

const DEFAULT_SETTINGS = {
  threshold: 50,          // 置信度阈值：最高分低于该值则不标注
  fallbackMode: "none",   // none = 不确定就不动；fixed = 用默认语言
  fallbackLang: "shell",  // fallbackMode 为 fixed 时使用
  detectOnSave: false,    // 保存笔记时自动识别
  enabledLangs: "",       // 只启用这些语言（英文 id，逗号分隔，留空=全部）
  excludeFolders: "",     // 排除的文件夹（逗号分隔，支持部分路径匹配）
  winLabel: "bat",        // Windows 命令（netsh、ipconfig 等）使用哪个标签
  uiLang: "auto",         // 界面语言：auto = 跟随 Obsidian / zh / en
  historyLimit: 20,
};

/* ============================ 多语言 / i18n ============================ */

const I18N = {
  zh: {
    ribbon: "识别当前笔记的代码块语言",
    cmdDetectCurrent: "识别当前笔记的代码块语言",
    cmdDetectVault: "识别整个库的所有代码块语言",
    cmdWrapSelection: "把选中内容包成代码块（自动识别语言）",
    cmdDetectSelection: "识别选中范围内的代码块",
    cmdUndoLast: "撤销上一次识别",

    noticeDetected: "已为《{name}》补上 {n} 个代码块的语言标记",
    noticeNothing: "《{name}》里没有需要补标注的代码块",
    noticeNoActiveFile: "请先打开一篇笔记",

    modalTitle: "识别整个库",
    modalDesc: "将扫描当前库里所有 Markdown 笔记，给没有语言标记的代码块自动补上标记。建议先备份库。",
    modalCount: "当前共 {n} 篇 Markdown 笔记。",
    btnCancel: "取消",
    btnScan: "开始扫描",
    scanning: "正在扫描整个库……",
    scanningProgress: "扫描中 {i}/{total}……",
    vaultDone: "扫描完成：{notes} 篇笔记，共补上 {blocks} 个代码块的语言标记",

    noticeNeedSelectionWrap: "请先选中要包成代码块的文字",
    noticeNeedSelectionDetect: "请先选中要识别的区域",
    noticeAmbiguous: "拿不准这段是什么语言，请手动标注",
    noticeNotDetected: "没识别出语言，请手动标注",
    noticeWrapped: "已包成 {lang} 代码块",
    noticeFenceDone: "已补上 {n} 个代码块的语言标记",
    noticeNoFenceInSelection: "选区内没有需要补标注的代码块",

    noticeNoUndo: "没有可撤销的记录",
    noticeUndoMissing: "原文件已不存在，无法撤销",
    noticeUndoDone: "已撤销《{name}》上次的识别修改",

    setHeading: "Obsidian 代码块语言自动识别 · 设置",
    setIntro: "执行「识别当前笔记的代码块语言」（或你绑的快捷键），就会扫描这篇笔记里所有没写语言的代码块，自动补上 shell / python / c 等标记。",
    setUiLangName: "界面语言",
    setUiLangDesc: "自动：Obsidian 是中文界面就显示中文，其他语言显示英文。切换后命令名称需要重启 Obsidian 才会变化。",
    setUiLangAuto: "跟随 Obsidian（自动）",
    setUiLangZh: "中文",
    setUiLangEn: "English",

    setThresholdName: "置信度阈值",
    setThresholdDesc: "最高得分低于这个值就不标注，防止猜错。数值越低识别越激进，越高越保守。推荐 45~55。",

    setFallbackName: "拿不准时怎么办",
    setFallbackDesc: "当程序判断不出语言（或两种语言分数太接近）时的处理方式。",
    setFallbackNone: "保持不标注（推荐）",
    setFallbackFixed: "统一标成默认语言",
    setFallbackLangName: "默认语言",
    setFallbackLangDesc: "拿不准时统一用这个标签，例如 shell、text。",

    setWinLabelName: "Windows 命令的标签",
    setWinLabelDesc: "netsh、ipconfig、dir /s 这类 Windows 命令识别出来后，用哪个代码块标签。高亮不生效时可以换一个试试。",
    setWinBat: "bat（推荐）",
    setWinCmd: "cmd",
    setWinPs: "powershell",
    setWinText: "text（不上色）",

    setAutoName: "保存笔记时自动识别",
    setAutoDesc: "打开后，每次保存笔记都会自动扫描并补标注。注意：这会自动改写你的笔记内容，不熟悉的阶段建议先关着，用快捷键手动执行。",

    setLangsName: "只启用部分语言",
    setLangsDesc: "填英文 id，逗号分隔，例如 shell,python,c,json。留空表示启用全部语言。",

    setExcludeName: "排除的文件夹",
    setExcludeDesc: "这些路径下的笔记不处理，多个用逗号分隔，例如 模板,存档。",

    manualHeading: "手动操作",
    setScanVaultName: "扫描整个库",
    setScanVaultDesc: "给所有笔记里没写语言的代码块补标记。批量操作前建议先备份库。",
    btnScanNow: "开始扫描",
    setUndoName: "撤销上一次识别",
    setUndoDesc: "当前有 {n} 条可撤销记录。",
    btnUndo: "撤销",
    setClearName: "清除撤销记录",
    setClearDesc: "只清除历史记录，不改动笔记内容。",
    btnClear: "清空",
    noticeCleared: "已清空撤销记录",

    supportedHeading: "支持识别的语言",
    hotkeyHeading: "怎么给命令绑快捷键",
    step1: "打开 设置 → 快捷键（Hotkeys）",
    step2: "搜索「识别当前笔记的代码块语言」",
    step3: "点右侧加号，按下你想用的组合键，例如 Ctrl+Shift+D",
    step4: "以后打开笔记按下它，就自动补全语言",
    hotkeyNote: "另外三条命令也可以绑：识别整个库、把选中内容包成代码块、识别选中范围内的代码块。",
    listSep: "、",
  },

  en: {
    ribbon: "Detect code block languages in current note",
    cmdDetectCurrent: "Detect code block languages in current note",
    cmdDetectVault: "Detect code block languages in the entire vault",
    cmdWrapSelection: "Wrap selection as a code block (auto-detect language)",
    cmdDetectSelection: "Detect code blocks inside the selection",
    cmdUndoLast: "Undo last detection",

    noticeDetected: "Added language tags to {n} code block(s) in \"{name}\"",
    noticeNothing: "No unlabeled code blocks found in \"{name}\"",
    noticeNoActiveFile: "Open a note first",

    modalTitle: "Detect the entire vault",
    modalDesc: "Every Markdown note in this vault will be scanned and unlabeled code blocks will get a language tag. Please back up your vault first.",
    modalCount: "{n} Markdown notes in this vault.",
    btnCancel: "Cancel",
    btnScan: "Start scanning",
    scanning: "Scanning the vault...",
    scanningProgress: "Scanning {i}/{total}...",
    vaultDone: "Done: {notes} note(s) scanned, {blocks} code block(s) tagged",

    noticeNeedSelectionWrap: "Select some text first",
    noticeNeedSelectionDetect: "Select the region you want to process first",
    noticeAmbiguous: "Not sure which language this is - please tag it manually",
    noticeNotDetected: "Language not detected - please tag it manually",
    noticeWrapped: "Wrapped as a {lang} code block",
    noticeFenceDone: "Added language tags to {n} code block(s)",
    noticeNoFenceInSelection: "No unlabeled code blocks in the selection",

    noticeNoUndo: "Nothing to undo",
    noticeUndoMissing: "The original file no longer exists, cannot undo",
    noticeUndoDone: "Reverted the last detection in \"{name}\"",

    setHeading: "Obsidian Codeblock Auto Lang · Settings",
    setIntro: "Run \"Detect code block languages in current note\" (or your shortcut) to scan this note and tag every code block that has no language.",
    setUiLangName: "Interface language",
    setUiLangDesc: "Auto follows Obsidian: Chinese UI shows Chinese, anything else shows English. Command names update after restarting Obsidian.",
    setUiLangAuto: "Follow Obsidian (auto)",
    setUiLangZh: "中文",
    setUiLangEn: "English",

    setThresholdName: "Confidence threshold",
    setThresholdDesc: "The best score must reach this value, otherwise the block stays untouched. Lower is bolder, higher is more conservative. 45-55 recommended.",

    setFallbackName: "When the language is unclear",
    setFallbackDesc: "What to do when the detector cannot decide, or when the two best candidates score too close to each other.",
    setFallbackNone: "Leave it unlabeled (recommended)",
    setFallbackFixed: "Tag it with a default language",
    setFallbackLangName: "Default language",
    setFallbackLangDesc: "Used when the language is unclear, e.g. shell or text.",

    setWinLabelName: "Tag for Windows commands",
    setWinLabelDesc: "Which tag to use for netsh, ipconfig, dir /s and similar commands. Change it if highlighting does not show up.",
    setWinBat: "bat (recommended)",
    setWinCmd: "cmd",
    setWinPs: "powershell",
    setWinText: "text (no highlighting)",

    setAutoName: "Detect on save",
    setAutoDesc: "Scan and tag automatically every time a note is saved. This rewrites your notes automatically - keep it off until you trust the results.",

    setLangsName: "Enable only some languages",
    setLangsDesc: "Comma separated ids, e.g. shell,python,c,json. Leave empty to enable all languages.",

    setExcludeName: "Excluded folders",
    setExcludeDesc: "Notes under these paths are skipped. Comma separated, e.g. templates,archive.",

    manualHeading: "Manual actions",
    setScanVaultName: "Scan the entire vault",
    setScanVaultDesc: "Tags every unlabeled code block in all notes. Back up the vault bef