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
    setScanVaultDesc: "Tags every unlabeled code block in all notes. Back up the vault before running.",
    btnScanNow: "Start scanning",
    setUndoName: "Undo last detection",
    setUndoDesc: "{n} undoable record(s) available.",
    btnUndo: "Undo",
    setClearName: "Clear undo history",
    setClearDesc: "Only clears the history list, notes are not modified.",
    btnClear: "Clear",
    noticeCleared: "Undo history cleared",

    supportedHeading: "Supported languages",
    hotkeyHeading: "How to bind a shortcut",
    step1: "Open Settings → Hotkeys",
    step2: "Search for \"Detect code block languages in current note\"",
    step3: "Click the plus icon and press the key combo you want, e.g. Ctrl+Shift+D",
    step4: "From then on, press it in any note to tag the code blocks",
    hotkeyNote: "The other commands can be bound the same way: entire vault, wrap selection, detect selection.",
    listSep: ", ",
  },
};

let UI_LANG = "en";

function setUiLang(lang) {
  UI_LANG = lang === "zh" ? "zh" : "en";
}

/* 自动检测界面语言：优先读 Obsidian 的语言设置，读不到就用系统语言，最后兜底英文 */
function detectUiLang(settings) {
  const pref = (settings && settings.uiLang) || "auto";
  if (pref === "zh" || pref === "en") return pref;

  let raw = "";
  try {
    raw = String((window.localStorage && window.localStorage.getItem("language")) || "").toLowerCase();
  } catch (e) {
    raw = "";
  }
  if (!raw) {
    try {
      raw = String(navigator.language || "").toLowerCase();
    } catch (e) {
      raw = "";
    }
  }
  if (raw.indexOf("zh") === 0 || raw.indexOf("chinese") !== -1) return "zh";
  return "en";
}

function T(key, vars) {
  const dict = I18N[UI_LANG] || I18N.en;
  let s = dict[key];
  if (s === undefined) s = I18N.en[key];
  if (s === undefined) s = key;
  if (vars) {
    for (const k in vars) s = s.split("{" + k + "}").join(String(vars[k]));
  }
  return s;
}



/* ============================ 工具函数 ============================ */

function cap(n, max) {
  return n > max ? max : n;
}

function countRe(text, re) {
  const m = text.match(re);
  return m ? m.length : 0;
}

// 逐行命中比例（忽略空行）
function lineRatio(lines, re) {
  const arr = [];
  for (const l of lines) if (l.trim() !== "") arr.push(l);
  if (!arr.length) return 0;
  const clean = new RegExp(re.source, re.flags.replace(/g/g, ""));
  let n = 0;
  for (const l of arr) if (clean.test(l)) n++;
  return n / arr.length;
}

function lineCount(lines, re) {
  let n = 0;
  for (const l of lines) if (re.test(l)) n++;
  return n;
}

/* ============================ 语言规则 ============================ */

const SHELL_CMDS = new Set(
  (
    "sudo su apt apt-get apt-cache dpkg rpm yum dnf pacman zypper apk snap flatpak " +
    "systemctl service journalctl iptables ip6tables ufw firewall-cmd nft iptables-restore " +
    "curl wget git docker docker-compose podman kubectl helm nmap masscan arp-scan " +
    "airmon-ng airodump-ng aircrack-ng aireplay-ng ifconfig iwconfig iw ip ss netstat route " +
    "chmod chown chgrp ls ll cd pwd pushd popd mkdir rmdir rm rmdel cp mv ln touch " +
    "tar gzip gunzip bzip2 xz unzip zip ssh scp sftp rsync ping traceroute tracepath dig " +
    "nslookup host whois nano vim vi nvim emacs cat head tail less more grep egrep fgrep " +
    "awk sed find xargs sort uniq wc cut tr tee ps top htop atop kill killall pkill pgrep " +
    "mount umount df du free uptime uname hostname hostnamectl date which whereis locate " +
    "man info ssh-keygen ssh-copy-id openssl gpg gpg2 crontab at useradd usermod userdel " +
    "groupadd groupdel passwd chpasswd reboot shutdown poweroff halt export source alias " +
    "unalias echo nohup screen tmux byobu vagrant ansible terraform ffmpeg ffprobe " +
    "python python3 pip pip3 node npm npx yarn pnpm go rustc cargo java javac mvn gradle " +
    "make cmake gcc g++ clang ld objdump readelf gdb tcpdump tshark hcxdumptool hcxtools " +
    "hashcat john msfconsole msfvenom searchsploit nc ncat netcat socat telnet ftp wpscan " +
    "sqlmap nikto gobuster dirb ffuf hydra macchanger rfkill nmcli dhclient dhcpcd modprobe " +
    "insmod rmmod lsmod dmesg strace ltrace lsof env printenv set unset history clear exit " +
    "logout chroot dd fdisk parted sfdisk mkfs fsck losetup swapon swapoff sysctl " +
    "update-alternatives apt-key xrandr xdg-open notify-send wine virsh samba smbclient " +
    "ethtool iwlist brctl bridge hcitool bluetoothctl adb fastboot esptool.py idf.py " +
    "arduino-cli avrdude openocd bash sh zsh dash fish eval exec command builtin type hash " +
    "umask ulimit wait jobs bg fg disown trap times dirs help let declare readonly shopt " +
    "getopts mapfile readarray shift return break continue reboot now install update upgrade " +
    "adduser deluser visudo ufw chattr lsattr fail2ban-client certbot mysql psql redis-cli " +
    "conda poetry pyenv expect sshpass ncdu tree jq yq 7z unrar supervisord apache2ctl " +
    "systemd-analyze localectl timedatectl loginctl nginx http https deb deb-src"
  ).split(/\s+/)
);

const WIN_CMDS = new Set(
  (
    "netsh advfirewall wlan ipv4 ipv6 interface firewall dir ipconfig ping copy xcopy robocopy move " +
    "del erase md mkdir rd rmdir cls net netstat sc tasklist taskkill schtasks reg set setx start " +
    "call type find findstr cd pushd popd chcp where attrib pause wmic shutdown restart tftp " +
    "diskpart bcdedit cacls icacls chkdsk sfc winget choco scoop certutil bitsadmin tree more " +
    "verify vol label path ftp telnet subst mklink assoc ftype doskey title color prompt"
  ).split(/\s+/)
);

function firstToken(line) {  let l = line.trim();
  if (l.startsWith("$ ")) l = l.slice(2).trim();
  if (l.startsWith("> ")) l = l.slice(2).trim();
  // 去除 VAR=value 前缀
  l = l.replace(/^[A-Za-z_][A-Za-z0-9_]*=\S*\s+/, "");
  const t = l.split(/[\s|&;<>()]+/)[0];
  return (t || "").toLowerCase();
}

const LANGS = [
  /* ---------------- shell ---------------- */
  {
    id: "shell",
    prio: 1,
    test: function (t, l) {
      let s = 0;
      if (/^#!\s*\/.*(?:bash|sh|zsh|dash|ksh|ash)/m.test(t)) s += 55;
      if (/^#!\s*\/(?:usr\/)?bin\/(?:env\s+)?(?:bash|sh)\b/m.test(t)) s += 15;

      let nonEmpty = 0;
      let hits = 0;
      let allCmds = true;
      for (const raw of l) {
        const line = raw.trim();
        if (line === "" || line.startsWith("#")) continue;
        nonEmpty++;
        const ft = firstToken(line);
        if (SHELL_CMDS.has(ft)) hits++;
        else if (line.length > 0) allCmds = false;
      }
      if (hits > 0) s += cap(hits * 20, 62);
      if (nonEmpty > 0 && nonEmpty <= 3 && allCmds) s += 30;
      else if (nonEmpty > 0 && nonEmpty <= 6) s += 14;

      if (/apt(-get)?\s+(install|update|upgrade|remove|purge|search)/.test(t)) s += 22;
      if (/systemctl\s+(start|stop|restart|status|enable|disable|reload)/.test(t)) s += 22;
      if (/iptables\b[^\n]*\s-[A-ZIDPF]/.test(t)) s += 26;
      if (/\b(?:nmap|arp-scan|airmon-ng|airodump-ng|aircrack-ng|hcxdumptool|hashcat|hydra)\b/.test(t)) s += 14;
      if (/\b(?:chmod|chown)\s+[+-]?[rwxugoa0-7]/.test(t)) s += 18;
      if (/\b(?:systemctl|journalctl|netstat|ifconfig|ip|ss)\b\s+[-a-z]/.test(t)) s += 8;
      if (/\|\s*\S/.test(t)) s += 8;
      if (/(?:^|\s)>>?\s*\S/.test(t)) s += 6;
      if (/&&|\|\|/.test(t)) s += 8;
      if (/\$\(|\$\{[^}]+\}/.test(t)) s += 10;
      if (/\$\{?\d+|[A-Z_]{3,}=/.test(t) === false) s += 0;
      if (/\/etc\/|\/var\/|\/usr\/|\/bin\/|\/tmp\/|\/home\//.test(t)) s += 8;
      if (/^\s*(?:if|then|elif|else|fi|for|while|do|done|case|esac)\b/m.test(t)) s += 12;
      if (/^\s*(?:echo|printf|read)\s+/m.test(t)) s += 6;
      if (/--[a-z][\w-]+/.test(t)) s += 6;
      if (/-[a-zA-Z]{1,3}\s+\S/.test(t)) s += 3;
      if (/^\s*(?:\.\/|\/usr\/bin\/|\/bin\/)/m.test(t)) s += 10;
      if (/\\$/.test(t)) s += 4;
      if (/[<>]\([^)]+\)/.test(t)) s += 10; // 进程替换 <(curl ...)
      if (/\\u@\\h|\\u@|\\033\[|\\e\[/.test(t)) s += 38; // PS1 之类的提示符串
      if (/^\s*[A-Z_][A-Z0-9_]*\s*=/.test(t)) s += 12;
      // 明显不是 shell 的排除
      if (/^\s*#include\s*[<"]/m.test(t)) s = 0;
      return s;
    },
  },

  /* ---------------- python ---------------- */
  {
    id: "python",
    prio: 2,
    test: function (t, l) {
      let s = 0;
      if (/^#!\s*.*python/m.test(t)) s += 60;
      s += cap(lineCount(l, /^\s*(?:import\s+[\w.]|from\s+[\w.]+\s+import\s)/) * 16, 48);
      if (/^\s*(?:import|from)\s/m.test(t)) s += 10;
      if (/\b(?:os|sys|re|json|time|math|random|requests|numpy|pandas)\.\w+/.test(t)) s += 12;
      if (/\(\s*__name__\s*\)/.test(t)) s += 18;
      s += cap(lineCount(l, /^\w+\s*=\s*\w+\s*\(/) * 6, 18);
      if (/^\s*def\s+[\w]+\s*\(/m.test(t)) s += 28;
      if (/if\s+__name__\s*==\s*['"]__main__['"]/.test(t)) s += 35;
      if (/^\s*class\s+[\w]+\s*(?:\(.*\))?\s*:/m.test(t)) s += 18;
      if (/^\s*(?:elif|except|finally)\b.*:\s*$/m.test(t)) s += 14;
      if (/^\s*(?:if|for|while|with|try|else)\b.*:\s*$/m.test(t)) s += 10;
      s += cap(lineCount(l, /^\s*(?:if|elif|else|for|while|with|try|except|finally)\b.*:\s*$/) * 12, 36);
      if (/\bfor\s+\w+\s+in\s+/.test(t)) s += 14;
      if (/print\s*\(/.test(t)) s += 14;
      if (/\bprint\s*\(/.test(t) && lineCount(l, /^\s*print\s*\(/) === 1 && l.filter((x) => x.trim()).length === 1) s += 34;
      s += cap(countRe(t, /\bself\./g) * 8, 24);
      if (/^@[\w.]+/m.test(t)) s += 8;
      if (/"""|'''/.test(t)) s += 8;
      if (/\b(?:None|True|False)\b/.test(t)) s += 10;
      if (/\b(?:lambda|yield|nonlocal|global)\b/.test(t)) s += 8;
      if (/\brange\s*\(|\blen\s*\(|\bstr\s*\(|\bint\s*\(/.test(t)) s += 6;
      if (/^\s*#.*$/m.test(t) && !/^\s*#include/m.test(t)) s += 3;
      if (/\bf\s*["']/.test(t) || /\bf["'][^"']*\{/.test(t)) s += 8;
      return s;
    },
  },

  /* ---------------- c ---------------- */
  {
    id: "c",
    prio: 3,
    test: function (t, l) {
      let s = 0;
      if (/^\s*#include\s*[<"]/m.test(t)) s += 40;
      if (/^\s*#define\b/m.test(t)) s += 18;
      if (/^\s*#(?:ifdef|ifndef|endif|pragma|elif)\b/m.test(t)) s += 10;
      if (/\bint\s+main\s*\(/.test(t)) s += 22;
      if (/\bprintf\s*\(|\bscanf\s*\(/.test(t)) s += 16;
      if (/\breturn\s+0\s*;/.test(t)) s += 12;
      if (/\b(?:uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|size_t|bool)\b/.test(t)) s += 18;
      if (/\b(?:HAL_|GPIO|NVIC|__HAL_|LL_)\w*/.test(t)) s += 22;
      if (/\btypedef\s+(?:struct|enum|union|\w+)/.test(t)) s += 12;
      if (/\bstruct\s+\w+\s*\{/.test(t)) s += 8;
      if (/\b(?:int|char|float|double|unsigned|signed|long|short|void)\b/.test(t)) s += 8;
      if (/\bfor\s*\(\s*(?:int|unsigned|size_t)\b/.test(t)) s += 8;
      if (/\b(?:int|void|char|float|double|unsigned|long|short)\b\s+\w+\s*\([^;]*\)\s*\{/.test(t)) s += 16;
      if (/\breturn\s+\w+\s*;/.test(t)) s += 6;
      if (/;\s*$/m.test(t)) s += cap(lineRatio(l, /;\s*$/) * 18, 18);
      if (/\{\s*$/m.test(t)) s += cap(lineRatio(l, /\{\s*$/) * 10, 10);
      // 明显不是 C 的排除
      if (/\bconsole\.log\s*\(|\bconst\s+\w+\s*=\s*(?:require|await)/.test(t)) s -= 25;
      if (/^\s*(?:def|import)\s+\w+/m.test(t)) s -= 25;
      if (/^#!/m.test(t) && !/^#include/m.test(t)) s -= 20;
      return s;
    },
  },

  /* ---------------- c++ ---------------- */
  {
    id: "cpp",
    prio: 4,
    test: function (t, l) {
      let s = 0;
      if (/^\s*#include\s*<(?:iostream|string|vector|map|algorithm|cstdio)>/m.test(t)) s += 45;
      if (/\bstd::/.test(t)) s += 25;
      if (/\bcout\s*<<|\bcin\s*>>/.test(t)) s += 25;
      if (/\b(?:vector|string|map|unordered_map|set|pair)\s*</.test(t)) s += 15;
      if (/\btemplate\s*</.test(t)) s += 15;
      if (/\bnamespace\s+\w+/.test(t)) s += 12;
      if (/\b(?:public|private|protected)\s*:/.test(t)) s += 12;
      if (/\bnullptr\b/.test(t)) s += 12;
      if (/\bclass\s+\w+\s*(?::\s*public\s+\w+)?\s*\{/.test(t)) s += 10;
      if (/\bnew\s+\w+\s*\(/.test(t)) s += 5;
      if (/\busing\s+namespace\b/.test(t)) s += 10;
      if (/\b(?:int|void)\s+main\s*\(/.test(t)) s += 5;
      if (/#include/.test(t) === false) s = Math.min(s, 40);
      return s;
    },
  },

  /* ---------------- javascript ---------------- */
  {
    id: "javascript",
    prio: 5,
    test: function (t, l) {
      let s = 0;
      s += cap(lineCount(l, /^\s*(?:const|let|var)\s+\w+\s*=/) * 14, 40);
      if (/=>/.test(t)) s += 14;
      if (/\bconsole\.(?:log|error|warn|debug)\s*\(/.test(t)) s += 22;
      if (/\bdocument\.|\bwindow\./.test(t)) s += 14;
      if (/\bfunction\s*\w*\s*\(/.test(t)) s += 12;
      if (/===|!==/.test(t)) s += 10;
      if (/require\s*\(\s*['"]|module\.exports/.test(t)) s += 18;
      if (/\bJSON\.(?:parse|stringify)\b/.test(t)) s += 8;
      if (/\.forEach\s*\(|\.map\s*\(|\.filter\s*\(|\.reduce\s*\(/.test(t)) s += 8;
      if (/`[^`]*\$\{/.test(t)) s += 12;
      if (/\basync\b.*\bawait\b|\bawait\s+\w/.test(t)) s += 10;
      if (/\bPromise\b|\.then\s*\(/.test(t)) s += 8;
      if (/\baddEventListener\s*\(/.test(t)) s += 12;
      if (/^\s*#include\s*[<"]/m.test(t)) s -= 30;
      if (/^\s*(?:def|import)\s+\w+/m.test(t)) s -= 25;
      return s;
    },
  },

  /* ---------------- typescript ---------------- */
  {
    id: "typescript",
    prio: 6,
    test: function (t, l) {
      let s = 0;
      if (/\binterface\s+\w+(?:\s*<|\s*\{)/.test(t)) s += 32;
      if (/\btype\s+\w+\s*=/.test(t)) s += 18;
      if (/\benum\s+\w+\s*\{/.test(t)) s += 16;
      s += cap(countRe(t, /:\s*(?:string|number|boolean|any|void|unknown|never|Date)\b/g) * 12, 24);
      if (/<\w+(?:,\s*\w+)*>\s*\(|\bArray<\w+>/.test(t)) s += 10;
      if (/\bas\s+(?:const|\w+)\b/.test(t)) s += 8;
      if (/\bexport\s+(?:interface|type|const|class)/.test(t)) s += 8;
      if (/\bimplements\s+\w+/.test(t)) s += 8;
      if (/\?\.\s*\w|\w!\s*\./.test(t)) s += 6;
      // 必须同时有点 JS 迹象，否则可能是普通注释文本
      if (!/(?:const|let|var|function|=>|import|export)\b/.test(t)) s = Math.min(s, 20);
      return s;
    },
  },

  /* ---------------- json ---------------- */
  {
    id: "json",
    prio: 7,
    test: function (t) {
      const x = t.trim();
      if (!x) return 0;
      const looksJson = /^[[{]/.test(x);
      if (!looksJson) return 0;
      try {
        JSON.parse(x);
        return 100;
      } catch (e) {
        /* 可能是带注释 / 尾逗号的宽松 JSON */
      }
      let s = 10;
      if (/^\s*"/m.test(x) || /"[^"\n]+"\s*:/.test(x)) s += 35;
      if (/:\s*(?:"|\[|\{|true|false|null|-?\d)/.test(x)) s += 20;
      if (/\{\s*\n?\s*"/.test(x) || /\[\s*\n?\s*\{/.test(x)) s += 15;
      if (/[^:,]\s*:\s*\S/.test(x) === false) s -= 20;
      return s;
    },
  },

  /* ---------------- yaml ---------------- */
  {
    id: "yaml",
    prio: 8,
    test: function (t, l) {
      const x = t.trim();
      if (!x) return 0;
      if (/^[[{]/.test(x) && /^[[{].*[\]}]$/s.test(x)) return 0;
      let s = 0;
      const kv = lineRatio(l, /^\s*[A-Za-z_][\w.-]*\s*:\s*(?:\S|$)/);
      const list = lineRatio(l, /^\s*-\s+/);
      if (kv > 0.5) s += 45;
      else if (kv > 0.25) s += 20;
      if (list > 0.4) s += 20;
      if (/^\s*-\s+[\w.-]+\s*:/m.test(t)) s += 15;
      if (/^\s*[\w.-]+:\s*$/m.test(t)) s += 10;
      if (/^\s*(?:version|services|image|ports|volumes|environment|name|apiVersion|kind|metadata)\s*:/m.test(t)) s += 20;
      if (/^\s*#.*$/m.test(t)) s += 4;
      if (/;\s*$/m.test(t)) s -= 25;
      if (/\{.*;.*\}/.test(t)) s -= 20;
      if (/\t/.test(t) && !/\n\s+\S/.test(t)) s -= 10;
      return s;
    },
  },

  /* ---------------- html ---------------- */
  {
    id: "html",
    prio: 9,
    test: function (t) {
      let s = 0;
      if (/<!DOCTYPE\s+html/i.test(t)) s += 50;
      if (/<html[\s>]|<\/html>/i.test(t)) s += 30;
      if (/<(?:head|body|div|span|p|a|ul|ol|li|table|tr|td|th|h[1-6]|section|header|footer|nav|form|input|button|label|select|option|textarea|img|br|hr|main|aside|article)\b/i.test(t)) s += 20;
      if (/<\/\w+>/.test(t)) s += 12;
      if (/<script[\s>]|<style[\s>]/.test(t)) s += 10;
      if (/<!--.*-->/.test(t)) s += 6;
      if (/<\w+[^>]*\s[\w-]+=(["'])/.test(t)) s += 8;
      if (/^<[a-z][^>\n]*>(?:.|\n)*<\/[a-z]+>\s*$/i.test(t.trim())) s += 20; // 单行完整标签对
      if (/^#include|^def |^import /m.test(t)) s -= 20;
      return s;
    },
  },

  /* ---------------- xml ---------------- */
  {
    id: "xml",
    prio: 10,
    test: function (t) {
      let s = 0;
      if (/^<\?xml/m.test(t)) s += 60;
      if (/<[\w:-]+(?:\s+[\w:-]+="[^"]*")*\s*\/?>/m.test(t)) s += 10;
      if (/<\/[\w:-]+>/.test(t)) s += 10;
      if (/xmlns(?::\w+)?=/.test(t)) s += 25;
      if (/<!DOCTYPE\s+\w+/.test(t) && !/html/i.test(t)) s += 10;
      if (/<html/i.test(t)) s -= 25;
      return s;
    },
  },

  /* ---------------- css ---------------- */
  {
    id: "css",
    prio: 11,
    test: function (t, l) {
      let s = 0;
      if (/[.#][\w-]+\s*(?:,|\{)/m.test(t)) s += 18;
      s += cap(lineCount(l, /^\s*(?:[.#][\w-]+|[\w-]+)(?:\s*,[^{]*)?\s*\{\s*$/) * 12, 36);
      if (/\b(?:color|background|background-color|margin|padding|font-size|font-family|display|flex|grid|border|width|height|position|top|left|z-index|text-align|line-height|opacity|transform)\s*:/i.test(t)) s += 18;
      if (/@media|@import|@keyframes|@font-face/i.test(t)) s += 20;
      if (/^\s*[\w-]+\s*:\s*[^;{}\n]+;\s*$/m.test(t)) s += 10;
      if (/px|em|rem|vh|vw|%/.test(t) && /:/.test(t)) s += 8;
      if (/[{}]/.test(t)) s += 4;
      if (/;\s*$/m.test(t) && !/^\s*[\w-]+\s*:\s/m.test(t)) s -= 15;
      return s;
    },
  },

  /* ---------------- sql ---------------- */
  {
    id: "sql",
    prio: 12,
    test: function (t) {
      let s = 0;
      if (/^\s*(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE|WITH|MERGE)\b/im.test(t)) s += 35;
      if (/\bFROM\s+\w/i.test(t)) s += 18;
      if (/\bWHERE\b/i.test(t)) s += 12;
      if (/\b(?:JOIN|INNER|LEFT|RIGHT|GROUP\s+BY|ORDER\s+BY|HAVING|UNION)\b/i.test(t)) s += 12;
      if (/\bVALUES\s*\(/i.test(t)) s += 14;
      if (/\b(?:int|varchar|text|datetime|primary\s+key|foreign\s+key|not\s+null)\b/i.test(t)) s += 12;
      if (/;\s*$/m.test(t)) s += 4;
      if (/^\s*(?:sudo|apt|curl|git)\b/m.test(t)) s -= 25;
      return s;
    },
  },

  /* ---------------- php ---------------- */
  {
    id: "php",
    prio: 13,
    test: function (t) {
      let s = 0;
      if (/<\?php/.test(t)) s += 70;
      if (/\$\w+\s*=/.test(t)) s += 12;
      if (/\->\w+/.test(t)) s += 8;
      if (/\becho\s+/.test(t)) s += 8;
      if (/\bfunction\s+\w+\s*\(/.test(t)) s += 6;
      if (/\b(?:namespace|use)\s+[\\\w]+/.test(t)) s += 8;
      return s;
    },
  },

  /* ---------------- ruby ---------------- */
  {
    id: "ruby",
    prio: 14,
    test: function (t, l) {
      let s = 0;
      if (/^\s*def\s+[\w!?]+/m.test(t)) s += 20;
      if (/^\s*end\s*$/m.test(t)) s += 15;
      if (/\bputs\s+/.test(t)) s += 14;
      if (/require\s+['"]/.test(t)) s += 12;
      if (/\bdo\s*\|[^|]*\|/.test(t)) s += 12;
      if (/^\s*:[a-z_]+/m.test(t)) s += 8;
      if (/\battr_(?:accessor|reader|writer)\b/.test(t)) s += 10;
      if (/\bnil\b/.test(t)) s += 8;
      if (/^\s*#.*$/m.test(t)) s += 4;
      return s;
    },
  },

  /* ---------------- go ---------------- */
  {
    id: "go",
    prio: 15,
    test: function (t) {
      let s = 0;
      if (/^\s*package\s+\w+/m.test(t)) s += 45;
      if (/\bfunc\s+(?:\([^)]*\)\s*)?\w+\s*\(/.test(t)) s += 25;
      if (/\bfmt\.\w+\s*\(/.test(t)) s += 18;
      if (/\w\s*:=/.test(t)) s += 15;
      if (/^\s*import\s+\(/m.test(t) || /^\s*import\s+"/m.test(t)) s += 15;
      if (/\bchan\b|\bgo\s+func\b|\bdefer\b/.test(t)) s += 10;
      if (/\berr\s*!=\s*nil\b/.test(t)) s += 10;
      return s;
    },
  },

  /* ---------------- rust ---------------- */
  {
    id: "rust",
    prio: 16,
    test: function (t) {
      let s = 0;
      if (/^\s*fn\s+\w+/m.test(t)) s += 22;
      if (/println!\s*\(|format!\s*\(|vec!\s*\[/.test(t)) s += 25;
      if (/\blet\s+mut\b/.test(t)) s += 18;
      if (/^\s*use\s+(?:std|crate|super)::/m.test(t)) s += 20;
      if (/\bimpl\s+\w+/.test(t) || /\bpub\s+fn\b/.test(t)) s += 12;
      if (/\b(?:Some|None|Ok|Err)\s*\(|\bOption</.test(t)) s += 10;
      if (/#\[derive\b/.test(t)) s += 15;
      if (/\bmatch\s+\w+\s*\{/.test(t)) s += 8;
      if (/\bunwrap\s*\(\s*\)/.test(t)) s += 6;
      return s;
    },
  },

  /* ---------------- java ---------------- */
  {
    id: "java",
    prio: 17,
    test: function (t) {
      let s = 0;
      if (/^\s*import\s+java[x]?\./m.test(t)) s += 30;
      if (/\bpublic\s+(?:final\s+)?class\s+\w+/.test(t)) s += 30;
      if (/\bpublic\s+static\s+void\s+main\s*\(/.test(t)) s += 40;
      if (/System\.(?:out|err)\.print/.test(t)) s += 22;
      if (/\bprivate\s+(?:static\s+)?\w+(?:<[\w,\s]+>)?\s+\w+/.test(t)) s += 10;
      if (/@Override|@Test/.test(t)) s += 10;
      if (/\bnew\s+(?:ArrayList|HashMap|StringBuilder|[A-Z]\w*)\s*(?:<|\()/.test(t)) s += 8;
      return s;
    },
  },

  /* ---------------- kotlin ---------------- */
  {
    id: "kotlin",
    prio: 18,
    test: function (t) {
      let s = 0;
      if (/^\s*fun\s+\w+\s*\(/m.test(t)) s += 20;
      if (/^\s*fun\s+main\b/m.test(t)) s += 25;
      if (/\b(?:val|var)\s+\w+(?:\s*:\s*\w+)?\s*=/.test(t)) s += 12;
      if (/println\s*\(/.test(t)) s += 8;
      if (/^\s*import\s+kotlin/m.test(t)) s += 20;
      if (/\?\.|\?:|\bcompanion\s+object\b/.test(t)) s += 8;
      return s;
    },
  },

  /* ---------------- swift ---------------- */
  {
    id: "swift",
    prio: 19,
    test: function (t) {
      let s = 0;
      if (/^\s*import\s+(?:UIKit|Foundation|SwiftUI)/m.test(t)) s += 35;
      if (/^\s*func\s+\w+\s*\([^)]*\)\s*(?:->\s*\w+\s*)?\{/m.test(t)) s += 20;
      if (/\blet\s+\w+\s*:\s*\w+/.test(t)) s += 15;
      if (/\bguard\s+let\b/.test(t)) s += 15;
      if (/@State|@IBOutlet|@objc|@escaping/.test(t)) s += 12;
      if (/\bvar\s+body\s*:\s*some\s+View\b/.test(t)) s += 12;
      return s;
    },
  },

  /* ---------------- lua ---------------- */
  {
    id: "lua",
    prio: 20,
    test: function (t, l) {
      let s = 0;
      if (/^\s*local\s+\w+/m.test(t)) s += 18;
      if (/\bfunction\s*[\w:.]*\s*\(/.test(t)) s += 12;
      if (/^\s*function\s+[\w:.]+\s*\(|function\s*\([^)]*\)\s*$/m.test(t)) s += 18;
      s += cap(lineCount(l, /^\s*end\s*$/) * 10, 20);
      if (/\bthen\b|\bend\b/.test(t)) s += 12;
      if (/require\s*\(?\s*["']/.test(t)) s += 12;
      if (/^\s*--\s*\[\[/m.test(t) || /--.*$/m.test(t)) s += 6;
      if (/\b(?:print|io\.write)\s*\(/.test(t)) s += 6;
      if (/~=|\.\./.test(t)) s += 5;
      return s;
    },
  },

  /* ---------------- perl ---------------- */
  {
    id: "perl",
    prio: 21,
    test: function (t) {
      let s = 0;
      if (/^\s*use\s+strict/m.test(t) || /^\s*use\s+warnings/m.test(t)) s += 40;
      if (/\bmy\s+[$@%]\w+/.test(t)) s += 20;
      if (/\$[\w]+\s*=~\s*(?:s|tr|m|y)\//.test(t)) s += 18;
      if (/^\s*print\s+["']/m.test(t)) s += 10;
      if (/\b(?:sub\s+\w+\s*\{|foreach\s+my)\b/.test(t)) s += 8;
      return s;
    },
  },

  /* ---------------- powershell ---------------- */
  {
    id: "powershell",
    prio: 22,
    test: function (t) {
      let s = 0;
      s += cap(countRe(t, /\b(?:Get|Set|New|Remove|Start|Stop|Restart|Test|Import|Export|Invoke|Write|Out|Select|Where|ForEach|Copy|Move|Add|Clear|Measure)-[A-Z]\w+/g) * 16, 48);
      if (/^\s*(?:Get|Set|New|Remove|Start|Stop|Restart|Test|Import|Export|Invoke|Write|Out|Select|Where|ForEach|Copy|Move|Add|Clear|Measure)-[A-Z]\w+\b/m.test(t)) s += 30;
      if (/\$env:/.test(t)) s += 25;
      if (/Write-Host|Write-Output/.test(t)) s += 18;
      if (/^\s*param\s*\(/m.test(t)) s += 12;
      if (/\[(?:string|int|bool|array|hashtable)\]\$/.test(t)) s += 12;
      if (/-Force\b|-ErrorAction\b|-Recurse\b|-WhatIf\b/.test(t)) s += 10;
      if (/\|\s*(?:Where-Object|ForEach-Object|Select-Object|Sort-Object|Measure-Object)/.test(t)) s += 12;
      if (/\$_./.test(t)) s += 6;
      return s;
    },
  },

  /* ---------------- dockerfile ---------------- */
  {
    id: "dockerfile",
    prio: 23,
    test: function (t, l) {
      let s = 0;
      if (/^\s*FROM\s+[\w./:@-]+/m.test(t)) s += 40;
      s += cap(lineCount(l, /^\s*(?:RUN|COPY|ADD|CMD|ENTRYPOINT|WORKDIR|ENV|EXPOSE|ARG|VOLUME|USER|LABEL|HEALTHCHECK)\s+/i) * 14, 56);
      if (/^\s*[\w-]+=.*\\$/m.test(t)) s += 6;
      if (/#\s*syntax/.test(t)) s += 10;
      return s;
    },
  },

  /* ---------------- ini ---------------- */
  {
    id: "ini",
    prio: 24,
    test: function (t, l) {
      let s = 0;
      if (/^\s*\[[\w.:-]+\]\s*$/m.test(t)) s += 32;
      const kv = lineRatio(l, /^\s*[\w.-]+\s*=\s*\S/);
      if (kv > 0.5) s += 22;
      if (kv >= 0.8 && (/^\s*[\w-]+(?:\.[\w-]+)+\s*=/m.test(t) || l.filter((x) => x.trim()).length >= 3)) s += 30;
      if (/^\s*;.*$/m.test(t)) s += 6;
      if (/=\s*"/.test(t)) s -= 18;
      if (/^\s*\[\[/m.test(t)) s -= 20;
      if (/^\s*[;#].*$/m.test(t) === false) s += 0;
      if (/^\s*(?:def|import|function|const)\b/m.test(t)) s -= 20;
      return s;
    },
  },

  /* ---------------- toml ---------------- */
  {
    id: "toml",
    prio: 25,
    test: function (t, l) {
      let s = 0;
      if (/^\s*\[\[?[\w.-]+\]\]?\s*$/m.test(t)) s += 26;
      if (/^\s*[\w.-]+\s*=\s*["'[{\d]/m.test(t)) s += 18;
      if (/^\s*\[\[.+\]\]\s*$/m.test(t)) s += 15;
      if (/=\s*"[\w.:/-]*"\s*$/m.test(t)) s += 20;
      if (/=\s*\d+(?:\.\d+)?\s*$/m.test(t)) s += 8;
      const kv = lineRatio(l, /^\s*[\w.-]+\s*=\s*["'[{]/);
      if (kv > 0.4) s += 14;
      if (/^\s*#.*$/m.test(t)) s += 4;
      if (/;\s*$/m.test(t)) s -= 20;
      return s;
    },
  },

  /* ---------------- makefile ---------------- */
  {
    id: "makefile",
    prio: 26,
    test: function (t, l) {
      let s = 0;
      if (/^[\w%.-]+\s*:[^=].*$/m.test(t) && /\n\t/.test(t)) s += 30;
      if (/^\s*\t[\w$(].*$/m.test(t)) s += 16;
      if (/\$\([A-Z_]+\)|\$\{[A-Z_]+\}/.test(t)) s += 22;
      if (/^\.PHONY\s*:/m.test(t)) s += 22;
      if (/\bCC\s*=|\bCFLAGS\s*=|\bgcc\b/.test(t)) s += 8;
      if (/^\s*include\s+[\w./]+\.mk/m.test(t)) s += 8;
      return s;
    },
  },

  /* ---------------- markdown ---------------- */
  {
    id: "markdown",
    prio: 27,
    test: function (t) {
      let s = 0;
      if (/^#{1,6}\s+\S/m.test(t)) s += 26;
      if (/\*\*[^*\n]+\*\*/.test(t)) s += 12;
      if (/\[[^\]\n]+\]\([^)\n]+\)/.test(t)) s += 18;
      if (/^[-*+]\s+\S/m.test(t)) s += 10;
      if (/^>\s+/m.test(t)) s += 8;
      if (/^\|.*\|.*\|/m.test(t)) s += 12;
      if (/^\s*(?:```|~~~)/m.test(t)) s += 10;
      return s;
    },
  },

  /* ---------------- asm ---------------- */
  {
    id: "assembly",
    prio: 28,
    test: function (t, l) {
      let s = 0;
      if (/^\s*(?:mov|lea|push|pop|call|ret|jmp|je|jne|cmp|xor|add|sub|and|or|test|inc|dec)\b/m.test(t)) s += 20;
      s += cap(lineCount(l, /^\s*(?:mov|lea|push|pop|call|ret|jmp|je|jne|cmp|xor|add|sub|and|or)\b/) * 8, 32);
      if (/^\s*(?:section|global|extern)\s+\./m.test(t)) s += 22;
      if (/\b(?:eax|ebx|ecx|edx|esi|edi|rax|rbx|rcx|rdx|esp|ebp|rsp|rbp)\b/.test(t)) s += 18;
      if (/;\s*$/m.test(t) && /^\s*#/.test(t) === false) s += 4;
      return s;
    },
  },

  /* ---------------- matlab ---------------- */
  {
    id: "matlab",
    prio: 29,
    test: function (t) {
      let s = 0;
      if (/^\s*function\s+[\[\w,]+\s*=\s*\w+\s*\(/m.test(t)) s += 22;
      if (/^\s*end\s*$/m.test(t)) s += 10;
      if (/\bdisp\s*\(|\bplot\s*\(|\bfigure\b/.test(t)) s += 14;
      if (/\.\s*[\^*/]/.test(t)) s += 12;
      if (/\.\*/g.test(t) || /\.\^/.test(t)) s += 8;
      if (/%[^\n]*$/m.test(t)) s += 6;
      if (/^\s*clc\s*;|^\s*clear\s*;/m.test(t)) s += 12;
      return s;
    },
  },

  /* ---------------- r ---------------- */
  {
    id: "r",
    prio: 30,
    test: function (t) {
      let s = 0;
      if (/<-\s*/.test(t)) s += 18;
      if (/\b(?:library|require)\s*\(/.test(t)) s += 20;
      if (/\bdata\.frame\s*\(/.test(t)) s += 16;
      if (/\b(?:ggplot|dplyr|tidyr|read\.csv|head|summary)\s*\(/.test(t)) s += 12;
      if (/function\s*\([^)]*\)\s*\{/.test(t)) s += 6;
      if (/#.*$/m.test(t) && !/#include/.test(t)) s += 4;
      return s;
    },
  },

  /* ---------------- windows 批处理 / cmd ---------------- */
  {
    id: "bat",
    prio: 31,
    test: function (t, l) {
      let s = 0;
      if (/^\s*@?echo\s+off\b/im.test(t)) s += 40;
      if (/^\s*netsh\b/im.test(t)) s += 30;

      let nonEmpty = 0;
      let hits = 0;
      let allWin = true;
      for (const raw of l) {
        const line = raw.trim();
        if (line === "" || line.startsWith("REM") || line.startsWith("::")) continue;
        nonEmpty++;
        const ft = line.split(/[\s=]+/)[0].toLowerCase();
        if (WIN_CMDS.has(ft)) hits++;
        else allWin = false;
      }
      if (hits > 0) s += cap(hits * 16, 48);
      if (hits > 0 && nonEmpty <= 3 && allWin) s += 20;

      // netsh / 防火墙规则里的 key=value 参数
      if (/\b(?:dir|action|localport|remoteip|protocol|profile|interfacetype|name)\s*=/i.test(t)) s += 14;
      if (/%[A-Za-z_][A-Za-z0-9_]*%|%~?[a-z]/i.test(t)) s += 12;
      if (/^\s*[a-z]+\s+\/[a-z]/im.test(t)) s += 10;
      if (/^\s*(?:rem|::)\s/im.test(t)) s += 6;
      if (/[A-Za-z]:\\/.test(t)) s += 8;

      if (/^\s*(?:sudo|apt|systemctl|curl|npm|git|docker|chmod|yum|systemd)\b/m.test(t)) s -= 25;
      if (/\$\w/.test(t)) s -= 15;
      if (/^\s*#include\s*[<"]/m.test(t)) s -= 30;
      return s;
    },
  },

  /* ---------------- nginx 配置 ---------------- */
  {
    id: "nginx",
    prio: 32,
    test: function (t) {
      let s = 0;
      if (/^\s*(?:server|http|events|upstream|location|stream|mail|map|geo)\b[^\n{]*\{/m.test(t)) s += 30;
      if (/\b(?:listen|server_name|proxy_pass|worker_connections|add_header|include|root|index|location|upstream|return\s+\d+)\b/.test(t)) s += 22;
      if (/\w+\s+\d+[kKmMgG]?\s*;/.test(t)) s += 8;
      if (/\$\w+/.test(t)) s += 4;
      if (/[.#][\w-]+\s*\{/.test(t)) s -= 20;
      if (/^\s*(?:apt|sudo|curl|git)\b/m.test(t)) s -= 25;
      return s;
    },
  },
];

/* ============================ 识别核心 ============================ */

function parseEnabledLangs(str) {
  if (!str || !str.trim()) return new Set();
  return new Set(
    str
      .split(/[,，\s]+/)
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean)
  );
}

function detectLanguage(text, settings) {
  if (!text || !text.trim()) return { lang: null, score: 0, ambiguous: false, second: null };

  const lines = text.split(/\r?\n/);
  const enabled = parseEnabledLangs(settings.enabledLangs);
  const results = [];

  for (const d of LANGS) {
    if (enabled.size && !enabled.has(d.id)) continue;
    let s = 0;
    try {
      s = d.test(text, lines) || 0;
    } catch (e) {
      s = 0;
    }
    if (s > 0) results.push({ id: d.id, score: Math.min(100, Math.round(s)), prio: d.prio || 0 });
  }

  if (!results.length) return { lang: null, score: 0, ambiguous: false, second: null };

  results.sort((a, b) => b.score - a.score || b.prio - a.prio);
  const top = results[0];
  const second = results[1] || null;

  const threshold = Number(settings.threshold) || 50;
  const winLabel = settings && settings.winLabel ? settings.winLabel : "bat";
  if (top.score < threshold) {
    return { lang: null, score: top.score, ambiguous: false, second: second ? second.id : null };
  }

  // 两个语言分数非常接近且都不算特别确定 → 判为模糊，不硬猜
  if (second && top.score < 92 && second.score >= top.score * 0.88) {
    const pair = [top.id, second.id].sort().join("|");
    // ini 与 toml 结构太像，用特征再分一次
    if (pair === "ini|toml") {
      const isToml = /^\s*\[\[/m.test(text) || /=\s*"[^"\n]*"\s*$/m.test(text);
      return { lang: isToml ? "toml" : "ini", score: top.score, ambiguous: false, second: second.id };
    }
    return { lang: null, score: top.score, ambiguous: true, second: second.id, candidate: top.id };
  }

  return { lang: top.id === "bat" ? winLabel : top.id, score: top.score, ambiguous: false, second: second ? second.id : null };
}

/* 解析 markdown，给没有语言标记的围栏代码块补上语言 */
function processMarkdown(content, settings, logger) {
  const nl = content.indexOf("\r\n") !== -1 ? "\r\n" : "\n";
  const lines = content.split(/\r?\n/);
  const out = lines.slice();
  let changed = 0;

  let start = 0;
  // 跳过 YAML front matter
  if (lines.length && lines[0].trim() === "---") {
    for (let k = 1; k < lines.length; k++) {
      if (lines[k].trim() === "---") {
        start = k + 1;
        break;
      }
    }
  }

  for (let i = start; i < lines.length; i++) {
    const m = lines[i].match(/^(\s{0,3})(`{3,}|~{3,})(.*)$/);
    if (!m) continue;

    const indent = m[1];
    const fence = m[2];
    const info = m[3].trim();
    const char = fence[0];
    const len = fence.length;

    // 找闭合围栏
    let closeIdx = -1;
    for (let j = i + 1; j < lines.length; j++) {
      const cm = lines[j].match(/^(\s{0,3})(`{3,}|~{3,})(\s*)$/);
      if (cm && cm[2][0] === char && cm[2].length >= len) {
        closeIdx = j;
        break;
      }
    }
    if (closeIdx === -1) break; // 没有闭合，后面不再处理

    if (info === "") {
      const body = lines.slice(i + 1, closeIdx).join("\n");
      const det = detectLanguage(body, settings);
      if (det.lang) {
        out[i] = indent + fence + det.lang;
        changed++;
        if (logger) logger(det);
      }
    }

    i = closeIdx;
  }

  return { text: out.join(nl), changed };
}

/* ============================ 插件主体 ============================ */

module.exports = class CodeBlockAutoLangPlugin extends Plugin {
  async onload() {
    await this.loadSettings();

    this._writing = new Set();
    this._debounce = new Map();

    this.addSettingTab(new CodeBlockAutoLangSettingTab(this.app, this));

    this.addRibbonIcon("wand", T("ribbon"), () => {
      this.detectActiveFile();
    });

    this.addCommand({
      id: "detect-current-note",
      name: T("cmdDetectCurrent"),
      callback: () => this.detectActiveFile(),
    });

    this.addCommand({
      id: "detect-vault",
      name: T("cmdDetectVault"),
      callback: () => this.confirmDetectVault(),
    });

    this.addCommand({
      id: "wrap-selection-as-code",
      name: T("cmdWrapSelection"),
      editorCallback: (editor) => this.wrapSelection(editor),
    });

    this.addCommand({
      id: "detect-selection-fences",
      name: T("cmdDetectSelection"),
      editorCallback: (editor) => this.detectSelectionFences(editor),
    });

    this.addCommand({
      id: "undo-last-detection",
      name: T("cmdUndoLast"),
      callback: () => this.undoLast(),
    });

    this.registerEvent(this.app.vault.on("modify", (file) => this.onFileModify(file)));
  }

  onunload() {
    for (const t of this._debounce.values()) clearTimeout(t);
    this._debounce.clear();
  }

  async loadSettings() {
    const data = (await this.loadData()) || {};
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
    const limit = Number(this.settings.historyLimit) || 20;
    this.history = Array.isArray(data.history)
      ? data.history.filter((e) => e && typeof e.before === "string" && e.before.length <= 400000).slice(-limit)
      : [];
    setUiLang(detectUiLang(this.settings));
  }

  async saveSettings() {
    await this.saveData(Object.assign({}, this.settings, { history: this.history || [] }));
  }

  isExcluded(file) {
    const ex = (this.settings.excludeFolders || "")
      .split(/[,，]/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!ex.length) return false;
    const p = file.path.replace(/\\/g, "/");
    return ex.some((f) => p.includes(f.replace(/\\/g, "/")));
  }

  pushHistory(entry) {
    if (!Array.isArray(this.history)) this.history = [];
    // 超大文件的原文不塞进 data.json，避免插件数据膨胀
    if (!entry || typeof entry.before !== "string" || entry.before.length > 400000) return;
    this.history.push(entry);
    const limit = Number(this.settings.historyLimit) || 20;
    while (this.history.length > limit) this.history.shift();
  }

  /* --------- 单个文件 --------- */

  async detectFile(file, quiet) {
    if (!file || !(file instanceof TFile)) return 0;
    if (file.extension !== "md") return 0;
    if (this.isExcluded(file)) return 0;

    const before = await this.app.vault.read(file);
    const { text, changed } = processMarkdown(before, this.settings);

    if (changed > 0 && text !== before) {
      this._writing.add(file.path);
      try {
        await this.app.vault.modify(file, text);
      } finally {
        setTimeout(() => this._writing.delete(file.path), 500);
      }
      this.pushHistory({ path: file.path, before, at: Date.now(), count: changed });
      await this.saveSettings();
      if (!quiet) new Notice(T("noticeDetected", { name: file.basename, n: changed }));
      return changed;
    }
    if (!quiet) new Notice(T("noticeNothing", { name: file.basename }));
    return 0;
  }

  async detectActiveFile() {
    const file = this.app.workspace.getActiveFile();
    if (!file) {
      new Notice(T("noticeNoActiveFile"));
      return;
    }
    await this.detectFile(file, false);
  }

  confirmDetectVault() {
    const modal = new Modal(this.app);
    modal.titleEl.setText(T("modalTitle"));
    modal.contentEl.createEl("p", { text: T("modalDesc") });
    const filesCount = this.app.vault.getMarkdownFiles().length;
    modal.contentEl.createEl("p", { text: T("modalCount", { n: filesCount }) });
    const row = modal.contentEl.createDiv({ cls: "modal-button-container" });

    const cancel = row.createEl("button", { text: T("btnCancel") });
    cancel.onclick = () => modal.close();

    const ok = row.createEl("button", { text: T("btnScan"), cls: "mod-cta" });
    ok.onclick = async () => {
      modal.close();
      await this.detectVault();
    };
    modal.open();
  }

  async detectVault() {
    const files = this.app.vault.getMarkdownFiles();
    let totalBlocks = 0;
    let touched = 0;
    const notice = new Notice(T("scanning"), 0);

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (this.isExcluded(f)) continue;
      const n = await this.detectFile(f, true);
      if (n > 0) {
        touched++;
        totalBlocks += n;
      }
      if (notice && notice.noticeEl) {
        notice.setMessage(T("scanningProgress", { i: i + 1, total: files.length }));
      }
    }

    notice.hide();
    new Notice(T("vaultDone", { notes: touched, blocks: totalBlocks }));
  }

  /* --------- 选区 --------- */

  wrapSelection(editor) {
    const sel = editor.getSelection();
    if (!sel || !sel.trim()) {
      new Notice(T("noticeNeedSelectionWrap"));
      return;
    }
    const det = detectLanguage(sel, this.settings);
    let lang = det.lang;
    if (!lang) {
      if (this.settings.fallbackMode === "fixed" && this.settings.fallbackLang) {
        lang = this.settings.fallbackLang;
      } else {
        new Notice(T(det.ambiguous ? "noticeAmbiguous" : "noticeNotDetected"));
        return;
      }
    }
    const fence = "```";
    editor.replaceSelection(`${fence}${lang}\n${sel}\n${fence}`);
    new Notice(T("noticeWrapped", { lang }));
  }

  detectSelectionFences(editor) {
    const sel = editor.getSelection();
    if (!sel || !sel.trim()) {
      new Notice(T("noticeNeedSelectionDetect"));
      return;
    }
    const { text, changed } = processMarkdown(sel, this.settings);
    if (changed > 0) {
      editor.replaceSelection(text);
      new Notice(T("noticeFenceDone", { n: changed }));
    } else {
      new Notice(T("noticeNoFenceInSelection"));
    }
  }

  /* --------- 撤销 --------- */

  async undoLast() {
    if (!this.history || !this.history.length) {
      new Notice(T("noticeNoUndo"));
      return;
    }
    const last = this.history.pop();
    const file = this.app.vault.getAbstractFileByPath(last.path);
    if (!file || !(file instanceof TFile)) {
      new Notice(T("noticeUndoMissing"));
      await this.saveSettings();
      return;
    }
    this._writing.add(file.path);
    try {
      await this.app.vault.modify(file, last.before);
    } finally {
      setTimeout(() => this._writing.delete(file.path), 500);
    }
    await this.saveSettings();
    new Notice(T("noticeUndoDone", { name: file.basename }));
  }

  /* --------- 保存时自动识别（可选） --------- */

  onFileModify(file) {
    if (!this.settings.detectOnSave) return;
    if (!(file instanceof TFile) || file.extension !== "md") return;
    if (this._writing.has(file.path)) return;
    if (this.isExcluded(file)) return;

    const prev = this._debounce.get(file.path);
    if (prev) clearTimeout(prev);
    const timer = setTimeout(async () => {
      this._debounce.delete(file.path);
      await this.detectFile(file, true);
    }, 1200);
    this._debounce.set(file.path, timer);
  }
};

// 供本地自测使用（Obsidian 运行时不受影响）
module.exports._internals = { detectLanguage, processMarkdown, LANGS, DEFAULT_SETTINGS, I18N, T, setUiLang, detectUiLang };

/* ============================ 设置界面（中英双语） ============================ */

class CodeBlockAutoLangSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    const ver = (this.plugin.manifest && this.plugin.manifest.version) || "";
    containerEl.createEl("h2", { text: T("setHeading") + (ver ? " · v" + ver : "") });
    containerEl.createEl("p", { cls: "setting-item-description", text: T("setIntro") });

    /* 界面语言 */
    new Setting(containerEl)
      .setName(T("setUiLangName"))
      .setDesc(T("setUiLangDesc"))
      .addDropdown((d) =>
        d
          .addOption("auto", T("setUiLangAuto"))
          .addOption("zh", T("setUiLangZh"))
          .addOption("en", T("setUiLangEn"))
          .setValue(this.plugin.settings.uiLang || "auto")
          .onChange(async (v) => {
            this.plugin.settings.uiLang = v;
            await this.plugin.saveSettings();
            setUiLang(detectUiLang(this.plugin.settings));
            this.display();
          })
      );

    /* 置信度 */
    new Setting(containerEl)
      .setName(T("setThresholdName"))
      .setDesc(T("setThresholdDesc"))
      .addSlider((s) =>
        s
          .setLimits(20, 95, 5)
          .setValue(Number(this.plugin.settings.threshold) || 50)
          .setDynamicTooltip()
          .onChange(async (v) => {
            this.plugin.settings.threshold = v;
            await this.plugin.saveSettings();
          })
      );

    /* 无法确定时 */
    new Setting(containerEl)
      .setName(T("setFallbackName"))
      .setDesc(T("setFallbackDesc"))
      .addDropdown((d) =>
        d
          .addOption("none", T("setFallbackNone"))
          .addOption("fixed", T("setFallbackFixed"))
          .setValue(this.plugin.settings.fallbackMode)
          .onChange(async (v) => {
            this.plugin.settings.fallbackMode = v;
            await this.plugin.saveSettings();
            this.display();
          })
      );

    if (this.plugin.settings.fallbackMode === "fixed") {
      new Setting(containerEl)
        .setName(T("setFallbackLangName"))
        .setDesc(T("setFallbackLangDesc"))
        .addText((t) =>
          t
            .setPlaceholder("shell")
            .setValue(this.plugin.settings.fallbackLang)
            .onChange(async (v) => {
              this.plugin.settings.fallbackLang = v.trim();
              await this.plugin.saveSettings();
            })
        );
    }

    /* Windows 命令标签 */
    new Setting(containerEl)
      .setName(T("setWinLabelName"))
      .setDesc(T("setWinLabelDesc"))
      .addDropdown((d) =>
        d
          .addOption("bat", T("setWinBat"))
          .addOption("cmd", T("setWinCmd"))
          .addOption("powershell", T("setWinPs"))
          .addOption("text", T("setWinText"))
          .setValue(this.plugin.settings.winLabel || "bat")
          .onChange(async (v) => {
            this.plugin.settings.winLabel = v;
            await this.plugin.saveSettings();
          })
      );

    /* 自动识别 */
    new Setting(containerEl)
      .setName(T("setAutoName"))
      .setDesc(T("setAutoDesc"))
      .addToggle((t) =>
        t.setValue(!!this.plugin.settings.detectOnSave).onChange(async (v) => {
          this.plugin.settings.detectOnSave = v;
          await this.plugin.saveSettings();
        })
      );

    /* 启用语言 */
    new Setting(containerEl)
      .setName(T("setLangsName"))
      .setDesc(T("setLangsDesc"))
      .addText((t) =>
        t
          .setPlaceholder("shell,python,c")
          .setValue(this.plugin.settings.enabledLangs)
          .onChange(async (v) => {
            this.plugin.settings.enabledLangs = v;
            await this.plugin.saveSettings();
          })
      );

    /* 排除文件夹 */
    new Setting(containerEl)
      .setName(T("setExcludeName"))
      .setDesc(T("setExcludeDesc"))
      .addText((t) =>
        t
          .setPlaceholder("templates,archive")
          .setValue(this.plugin.settings.excludeFolders)
          .onChange(async (v) => {
            this.plugin.settings.excludeFolders = v;
            await this.plugin.saveSettings();
          })
      );

    /* 操作按钮 */
    containerEl.createEl("h3", { text: T("manualHeading") });

    new Setting(containerEl)
      .setName(T("setScanVaultName"))
      .setDesc(T("setScanVaultDesc"))
      .addButton((b) => b.setButtonText(T("btnScanNow")).onClick(() => this.plugin.confirmDetectVault()));

    new Setting(containerEl)
      .setName(T("setUndoName"))
      .setDesc(T("setUndoDesc", { n: this.plugin.history ? this.plugin.history.length : 0 }))
      .addButton((b) =>
        b.setButtonText(T("btnUndo")).onClick(async () => {
          await this.plugin.undoLast();
          this.display();
        })
      );

    new Setting(containerEl)
      .setName(T("setClearName"))
      .setDesc(T("setClearDesc"))
      .addButton((b) =>
        b.setButtonText(T("btnClear")).onClick(async () => {
          this.plugin.history = [];
          await this.plugin.saveSettings();
          new Notice(T("noticeCleared"));
          this.display();
        })
      );

    /* 支持的语言一览 */
    containerEl.createEl("h3", { text: T("supportedHeading") });
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: LANGS.map((d) => d.id).join(T("listSep")),
    });

    /* 快捷键说明 */
    containerEl.createEl("h3", { text: T("hotkeyHeading") });
    const steps = containerEl.createEl("ol");
    [T("step1"), T("step2"), T("step3"), T("step4")].forEach((t) => steps.createEl("li", { text: t }));

    containerEl.createEl("p", { cls: "setting-item-description", text: T("hotkeyNote") });
  }
}
