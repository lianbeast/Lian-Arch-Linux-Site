/**
 * Terminal game data — the static content the component renders.
 *
 * Split from `Terminal.jsx` so the UI layer stays under ~300 lines and because
 * this data is what you'd edit if you want to add commands or tweak the
 * simulated packages list. It is pure data: no React, no refs, no effects.
 *
 * Keep each entry simple. The rendering path only branches on `kind`:
 *   'out'     → normal terminal text (white)
 *   'out-dim' → muted / secondary text (grey)
 *   'out-ok'  → success confirmation (green)
 *   'bar'     → progress bar; handled differently by the renderer.
 */

/* NEOFetch ASCII art with its right-hand column of system info. */
export const NEOFETCH_LOGO = [
  '                   -`',
  '                  .o+`               root@archbox',
  '                 `ooo/               -------------',
  '                `+oooo:              OS: Arch Linux x86_64',
  '               `+oooooo:             Kernel: 6.10.5-arch1-1',
  '               -+oooooo+:            Uptime: 3 days, 4 hours',
  '             `/:-:++oooo+:           Packages: 1,247 (pacman)',
  '            `/++++/++++-:++-:`       Shell: zsh 5.9',
  '           `/++++++++++++-:.`        Terminal: kitty 0.36',
  '          `/+++ooooooooooooo/`       DE: Hyprland (Wayland)',
  '         ./ooosssso++osssssso+`      CPU: AMD Ryzen 7 (16) @ 4.7GHz',
  '        .oossssso-````/ossssss+`     GPU: AMD Radeon Graphics',
  '       -osssssso.      :ssssssso.    Memory: 3120MiB / 32000MiB',
  '      :osssssss/        osssso+++/',
  '     /ossssssss/        +ssssooo/-`',
  '   `/ossssso+/:-        -:/+osssso+-`',
  '  `+sso+:-`                 `.-/+oso:',
  ' `++:.                           `-/+:',
  ' .`                                 `:/',
]

/* A small local mirror of real pacman output shape — ten representative packages. */
export const PKG_DB = [
  { name: 'firefox', repo: 'extra', ver: '129.0.2-1', desc: 'Standalone web browser from Mozilla' },
  { name: 'linux', repo: 'core', ver: '6.10.5-arch1-1', desc: 'The Linux kernel and modules' },
  { name: 'linux-lts', repo: 'core', ver: '6.6.47-1', desc: 'The LTS Linux kernel and modules' },
  { name: 'pacman', repo: 'core', ver: '6.1.0-3', desc: 'A library-based package manager with dependency resolution' },
  { name: 'neovim', repo: 'extra', ver: '0.10.1-1', desc: 'Vim-fork focused on extensibility and agility' },
  { name: 'git', repo: 'extra', ver: '2.46.0-1', desc: 'The fast distributed version control system' },
  { name: 'hyprland', repo: 'extra', ver: '0.42.0-1', desc: 'A dynamic tiling Wayland compositor based on wlroots' },
  { name: 'zsh', repo: 'extra', ver: '5.9-1', desc: 'A very advanced and programmable command interpreter' },
  { name: 'btrfs-progs', repo: 'core', ver: '6.10.1-1', desc: 'Btrfs filesystem utilities' },
  { name: 'docker', repo: 'extra', ver: '27.1.1-1', desc: 'Pack, ship and run any application as a lightweight container' },
]

/** Commands that tab-completion and help text both reference. */
export const KNOWN_COMMANDS = [
  'pacman -Syu',
  'pacman -Q',
  'pacman -Ss',
  'neofetch',
  'uname -a',
  'ls',
  'echo',
  'whoami',
  'uptime',
  'man pacman',
  'cowsay',
  'fortune',
  'clear',
  'help',
]

/** Line items the `help` command prints. Also drives the ghost-completion set. */
export const HELP_LINES = [
  { kind: 'out', text: 'Built-in commands:' },
  { kind: 'out-dim', text: '  pacman -Syu         full system upgrade (animated)' },
  { kind: 'out-dim', text: '  pacman -Q           list a few installed packages' },
  { kind: 'out-dim', text: '  pacman -Ss <name>   search the package database' },
  { kind: 'out-dim', text: '  neofetch            system info with the Arch logo' },
  { kind: 'out-dim', text: '  uname -a            kernel and architecture info' },
  { kind: 'out-dim', text: '  ls                  list home directory (try dotfiles)' },
  { kind: 'out-dim', text: '  echo <text>         print text' },
  { kind: 'out-dim', text: '  whoami              current user' },
  { kind: 'out-dim', text: '  uptime              how long this box has been up' },
  { kind: 'out-dim', text: '  man pacman          pacman synopsis' },
  { kind: 'out-dim', text: '  clear               wipe the screen' },
  { kind: 'out-dim', text: '  cowsay <text>       moo' },
  { kind: 'out-dim', text: '  fortune             random wisdom' },
  { kind: 'out-dim', text: '  help                this list' },
  { kind: 'out-dim', text: 'Tab completes a command; up/down walks history.' },
]

/**
 * Every built-in command response.
 *
 * Keyed by command name for direct lookup at runtime. Add new entries here and
 * they will just work — the component looks them up by name, nothing else to hook up.
 */
export const BASE_COMMANDS = {
  'pacman -Q': [
    { kind: 'out', text: 'linux 6.10.5.arch1-1' },
    { kind: 'out', text: 'pacman 6.1.0-3' },
    { kind: 'out', text: 'systemd 256.4-2' },
    { kind: 'out', text: 'wayland 1.23.0-1' },
    { kind: 'out', text: '... 1,247 packages total' },
  ],
  'uname -a': [
    { kind: 'out', text: 'Linux archbox 6.10.5-arch1-1 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux' },
  ],
  neofetch: NEOFETCH_LOGO.map((text, i) => ({ kind: i < 2 ? 'out' : 'out-dim', text })),
  ls: [
    { kind: 'out', text: 'Documents  Downloads  Music  Pictures  Projects  dotfiles' },
    { kind: 'out-dim', text: '.  ..  .bashrc  .config  .zshrc  .vimrc' },
  ],
  whoami: [{ kind: 'out', text: 'root' }],
  uptime: [
    { kind: 'out', text: ' 20:41:02 up 3 days,  4:12,  1 user,  load average: 0.42, 0.35, 0.31' },
  ],
  cowsay: [
    { kind: 'out', text: ' _______' },
    { kind: 'out', text: '< hello from arch >' },
    { kind: 'out', text: ' -------' },
    { kind: 'out', text: '        \\   ^__^' },
    { kind: 'out', text: '         \\  (oo)\\_______' },
    { kind: 'out', text: '            (__)\\       )\\/\\' },
    { kind: 'out', text: '                ||----w |' },
    { kind: 'out', text: '                ||     ||' },
  ],
  fortune: [
    { kind: 'out', text: '"The price of freedom is eternal vigilance." — Thomas Jefferson' },
    { kind: 'out', text: '"With great power comes great responsibility." — Unknown' },
    { kind: 'out', text: '"In theory, there is no difference between theory and practice.' },
    { kind: 'out', text: '   In practice, there is." — Yogi Berra' },
    { kind: 'out', text: '"Talk is cheap. Show me the code." — Linus Torvalds' },
    { kind: 'out', text: '"Any fool can write code that a computer can understand.' },
    { kind: 'out', text: '   Good programmers write code that humans can understand." — Martin Fowler' },
    { kind: 'out', text: '"Sometimes it pays to stay in bed on Monday, rather than spending' },
    { kind: 'out', text: '   the rest of the week debugging Monday\'s code." — Dan Salomon' },
  ],
  'man pacman': [
    { kind: 'out', text: 'PACMAN(8)              System Administration              PACMAN(8)' },
    { kind: 'out-dim', text: '' },
    { kind: 'out', text: 'NAME' },
    { kind: 'out-dim', text: '       pacman - package manager with dependency resolution' },
    { kind: 'out', text: 'SYNOPSIS' },
    { kind: 'out-dim', text: '       pacman <operation> [options] [targets] ...' },
    { kind: 'out-dim', text: '       -S install, -Syu full upgrade, -Ss search, -R remove, -Q query' },
    { kind: 'out-dim', text: '       (Q for more, but honestly the wiki has you covered.)' },
  ],
  help: HELP_LINES,
}

/**
 * Animated pacman -Syu transcript.
 *
 * Each step is either `{ kind: 'out', text }`, `{ kind: 'out-ok', text }`,
 * or `{ kind: 'bar', label, delay }`. Delay defaults to 80 ms when omitted.
 */
export const SYU_SCRIPT = [
  { kind: 'out', text: ':: Synchronizing package databases...', delay: 100 },
  { kind: 'bar', label: 'core', delay: 300 },
  { kind: 'bar', label: 'extra', delay: 300 },
  { kind: 'bar', label: 'multilib', delay: 300 },
  { kind: 'out', text: ':: Starting full system upgrade...', delay: 200 },
  { kind: 'out', text: 'resolving dependencies...' },
  { kind: 'out', text: 'looking for conflicting packages...' },
  { kind: 'out', text: '' },
  { kind: 'out', text: 'Packages (3) linux-6.10.6-1  nvidia-555.58-2  zsh-5.9-2' },
  { kind: 'out', text: '' },
  { kind: 'out', text: 'Total Download Size:   312.42 MiB' },
  { kind: 'out', text: 'Total Installed Size:  1,204.00 MiB' },
  { kind: 'out', text: '' },
  { kind: 'bar', label: 'linux-6.10.6-1', delay: 400 },
  { kind: 'bar', label: 'nvidia-555.58-2', delay: 300 },
  { kind: 'bar', label: 'zsh-5.9-2', delay: 200 },
  { kind: 'out', text: 'checking keys in keyring...', delay: 150 },
  { kind: 'bar', label: 'progress', delay: 300 },
  { kind: 'out', text: 'checking package integrity...' },
  { kind: 'out', text: 'loading package files...' },
  { kind: 'bar', label: 'install', delay: 400 },
  { kind: 'out', text: 'checking for file conflicts...' },
  { kind: 'out', text: 'installing linux...' },
  { kind: 'out', text: 'installing nvidia...' },
  { kind: 'out', text: 'installing zsh...' },
  { kind: 'out', text: ':: Running post-transaction hooks...' },
  { kind: 'out', text: '(1/3) Reloading system manager configuration' },
  { kind: 'out', text: '(2/3) Arming ConditionNeedsUpdate' },
  { kind: 'out', text: '(3/3) Updating module dependencies' },
  { kind: 'out', text: '' },
  { kind: 'out-ok', text: '# upgrade complete - system is current. nothing was held back.' },
]

/** Pre-rendered static equivalent shown when reduced-motion is active. */
export function buildSyuStatic() {
  return SYU_SCRIPT.map((s) =>
    s.kind === 'bar'
      ? { kind: 'out-dim', text: ` ${s.label.padEnd(18, ' ')} [################] 100%` }
      : s,
  )
}

/** Cached pre-rendered version for reduced-motion mode (avoids re-mapping on each render). */
export const SYU_STATIC = buildSyuStatic()

/** Width of the box-drawing progress bar used during animation. */
export const BAR_WIDTH = 16

/** Chip buttons shown below the terminal. Edits here change both UI and available completions. */
export const CHIPS = ['pacman -Syu', 'neofetch', 'pacman -Ss firefox', 'uname -a', 'cowsay hello', 'fortune']

/** Announced to screen readers once the animated script finishes. */
export const SYU_SUMMARY = 'Upgrade complete. Three packages upgraded, nothing held back.'
