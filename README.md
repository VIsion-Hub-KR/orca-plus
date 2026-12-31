---
title: "Orca+"
scope: public
sensitivity: public
owner: Vision Hub
summary: "공식 Orca에 칸 정리와 확대, 상태 불빛, 질문 띠, 질문 이동을 더한 Windows·macOS용 앱입니다."
tags: [Orca, Windows, macOS, Claude Code, Codex, Antigravity]
created: "2026.12.25.(금) 오후 5:37"
updated: "2026.12.31.(목) 오후 10:13"
version: "zoom.35"
---

<callout>
<toggle>

**목차**

<table-of-contents color="gray" />
</toggle>
</callout>

<callout icon="📌" color="gray_bg">

**3줄 요약**

- Orca+는 공식 Orca에 15가지 기능을 더한 앱입니다. **[Windows용 받기](https://github.com/VIsion-Hub-KR/orca-plus/releases/download/v1.4.324-zoom.35/Orca%2B-1.4.324-windows.exe)** · **[맥용 받기](https://github.com/VIsion-Hub-KR/orca-plus/releases/download/v1.4.324-zoom.35/Orca%2B-1.4.324.dmg)**
- 새로 여는 Claude Code, Codex, 안티그래비티 칸이 지금 화면의 글자 비율로 열립니다.
- 모든 변경은 Issue와 PR로 남깁니다. 현황판은 [#37](https://github.com/VIsion-Hub-KR/orca-plus/issues/37)입니다.
</callout>

## 내려받기

<a href="https://github.com/VIsion-Hub-KR/orca-plus/releases/download/v1.4.324-zoom.35/Orca%2B-1.4.324-windows.exe"><img src="https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-81/button-windows.png" width="300" alt="Windows용 받기"></a> <a href="https://github.com/VIsion-Hub-KR/orca-plus/releases/download/v1.4.324-zoom.35/Orca%2B-1.4.324.dmg"><img src="https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-81/button-mac.png" width="300" alt="맥용 받기"></a>

| 내 컴퓨터 | 받을 파일 | 필요한 것 |
|---|---|---|
| Windows | [Orca+-1.4.324-windows.exe](https://github.com/VIsion-Hub-KR/orca-plus/releases/download/v1.4.324-zoom.35/Orca%2B-1.4.324-windows.exe) | 64비트 Windows |
| 맥 | [Orca+-1.4.324.dmg](https://github.com/VIsion-Hub-KR/orca-plus/releases/download/v1.4.324-zoom.35/Orca%2B-1.4.324.dmg) | Apple 칩(M1 이상), macOS 13.4 이상 |

공식 Orca를 쓰고 있었다면 먼저 닫으세요. 쓰던 대화와 로그인은 그대로 이어집니다.

### Windows에서 브라우저가 파일을 막으면

아직 받은 사람이 적은 파일이라 브라우저가 한 번 멈춥니다. Edge에서는 이렇게 받습니다.

1. 파일 옆의 **···** 을 누르고 **유지**를 누릅니다.
2. 파란 단추는 **삭제**입니다. 누르지 말고, 그 옆의 화살표를 누릅니다.
3. **그래도 계속**을 누릅니다.

![점 세 개, 유지, 화살표, 그래도 계속을 차례로 누릅니다](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-83/keep.png)

### Windows에 설치하기

1. 받은 파일을 두 번 누릅니다.
2. 파란 경고가 나오면 **추가 정보**를 누릅니다. 개인이 만든 앱이라 인증서가 없어서 나옵니다.
3. 앱 이름이 `Orca+-1.4.324-windows.exe`인지 보고 **실행**을 누릅니다.
4. **설치**를 누르고, 끝나면 **마침**을 누릅니다. 처음 열 때는 조금 걸립니다.

![추가 정보를 누른 뒤 앱 이름을 보고 실행을 누릅니다](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-81/warning.png)

**실행** 단추가 없으면 설치하지 마세요. Windows의 스마트 앱 컨트롤이 켜져 있어서 그렇습니다. 보안 기능을 끄는 것은 권하지 않습니다. 회사 컴퓨터라면 담당자에게 먼저 물어보세요.

### 맥에 설치하기

1. 받은 파일을 열고 Orca+를 응용 프로그램 폴더로 옮깁니다.
2. Orca+를 엽니다. 확인할 수 없는 앱이라는 경고가 나오면 닫습니다.
3. **시스템 설정 → 개인정보 보호 및 보안**에서 아래로 내려가 **그래도 열기**를 누릅니다.

만든 사람의 맥이 아닌 다른 맥에서의 첫 설치는 아직 시험하지 않았습니다. 막히면 [Issue](https://github.com/VIsion-Hub-KR/orca-plus/issues/new/choose)로 알려 주세요.

### 새 판으로 바꾸기

Orca+는 저절로 업데이트되지 않습니다. 이 페이지에서 새 파일을 받아 다시 설치합니다.

## 한눈에 보는 기능

![Windows의 Orca+. 질문 띠가 주황, 초록, 파랑으로 보입니다](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-75/windows.png)

![Claude Code, Codex, 안티그래비티 칸의 질문 띠와 이동 버튼](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-32/three.jpg)

| 기능 | 하는 일 | 쓰는 법 | 판 | Issue | PR |
|---|---|---|---|---|---|
| **탭 그룹 너비 맞추기** | 좌우 칸을 모두 같은 너비로 | Ctrl+Alt+I<br>맥 ⌘⌥I | 이전 도구 | [#1](https://github.com/VIsion-Hub-KR/orca-plus/issues/1) [#8](https://github.com/VIsion-Hub-KR/orca-plus/issues/8) | [#39](https://github.com/VIsion-Hub-KR/orca-plus/pull/39) [#46](https://github.com/VIsion-Hub-KR/orca-plus/pull/46) |
| **한 칸만 넓히기** | 원래 폭의 2배 또는 3배로 늘리고 다시 복원 | 터미널 빈 곳을 두 번 또는 세 번 클릭 | zoom.34 | [#109](https://github.com/VIsion-Hub-KR/orca-plus/issues/109) | [#110](https://github.com/VIsion-Hub-KR/orca-plus/pull/110) |
| **탭 그룹 높이 맞추기** | 위아래 칸을 모두 같은 높이로 | Ctrl+Alt+O<br>맥 ⌘⌥O | 이전 도구 | [#2](https://github.com/VIsion-Hub-KR/orca-plus/issues/2) [#8](https://github.com/VIsion-Hub-KR/orca-plus/issues/8) | [#40](https://github.com/VIsion-Hub-KR/orca-plus/pull/40) [#46](https://github.com/VIsion-Hub-KR/orca-plus/pull/46) |
| **옆 칸으로 넘어가기** | 누를 때마다 다음 칸, 마지막 다음은 첫 칸 | Alt+\` · Alt+Shift+\`<br>맥 Option+Tab · Option+Shift+Tab | zoom.8 | [#9](https://github.com/VIsion-Hub-KR/orca-plus/issues/9) | [#47](https://github.com/VIsion-Hub-KR/orca-plus/pull/47) |
| **모든 터미널 확대·축소** | 가려진 탭과 다른 창까지 한 번에 같은 크기로 | Ctrl+Alt+= · − · 0<br>맥 ⌘⌥+ · − · 0 | zoom.6 | [#3](https://github.com/VIsion-Hub-KR/orca-plus/issues/3) [#4](https://github.com/VIsion-Hub-KR/orca-plus/issues/4) [#5](https://github.com/VIsion-Hub-KR/orca-plus/issues/5) [#8](https://github.com/VIsion-Hub-KR/orca-plus/issues/8) | [#41](https://github.com/VIsion-Hub-KR/orca-plus/pull/41) [#42](https://github.com/VIsion-Hub-KR/orca-plus/pull/42) [#43](https://github.com/VIsion-Hub-KR/orca-plus/pull/43) [#46](https://github.com/VIsion-Hub-KR/orca-plus/pull/46) |
| **새 칸도 지금 비율로** | 새로 여는 AI와 터미널을 화면의 다른 칸과 같은 글자 비율로 | 자동 | zoom.35 | [#111](https://github.com/VIsion-Hub-KR/orca-plus/issues/111) | [#112](https://github.com/VIsion-Hub-KR/orca-plus/pull/112) |
| **금빛 = 작업 중** | AI가 답변을 만드는 칸과 탭을 금빛으로 | 자동. ESC로 멈추면 꺼지고 잠시 뒤 파란 불빛 | zoom.11 | [#16](https://github.com/VIsion-Hub-KR/orca-plus/issues/16) [#17](https://github.com/VIsion-Hub-KR/orca-plus/issues/17) [#22](https://github.com/VIsion-Hub-KR/orca-plus/issues/22) [#24](https://github.com/VIsion-Hub-KR/orca-plus/issues/24) [#85](https://github.com/VIsion-Hub-KR/orca-plus/issues/85) [#86](https://github.com/VIsion-Hub-KR/orca-plus/issues/86) | [#52](https://github.com/VIsion-Hub-KR/orca-plus/pull/52) [#53](https://github.com/VIsion-Hub-KR/orca-plus/pull/53) [#58](https://github.com/VIsion-Hub-KR/orca-plus/pull/58) [#60](https://github.com/VIsion-Hub-KR/orca-plus/pull/60) [#87](https://github.com/VIsion-Hub-KR/orca-plus/pull/87) [#88](https://github.com/VIsion-Hub-KR/orca-plus/pull/88) |
| **파란 불빛 = 끝남** | 답변이 끝난 칸과 탭을 파란색으로. 뒤 작업이 남아 있어도 바로 켜짐 | 자동. 클릭하거나 입력하면 꺼짐 | zoom.9 | [#14](https://github.com/VIsion-Hub-KR/orca-plus/issues/14) [#85](https://github.com/VIsion-Hub-KR/orca-plus/issues/85) [#86](https://github.com/VIsion-Hub-KR/orca-plus/issues/86) [#92](https://github.com/VIsion-Hub-KR/orca-plus/issues/92) | [#51](https://github.com/VIsion-Hub-KR/orca-plus/pull/51) [#87](https://github.com/VIsion-Hub-KR/orca-plus/pull/87) [#88](https://github.com/VIsion-Hub-KR/orca-plus/pull/88) [#99](https://github.com/VIsion-Hub-KR/orca-plus/pull/99) |
| **내 질문을 위에 고정** | 맨 아래까지 내려도 마지막 질문을 자르지 않고 표시 | 자동 | zoom.12 | [#18](https://github.com/VIsion-Hub-KR/orca-plus/issues/18) [#19](https://github.com/VIsion-Hub-KR/orca-plus/issues/19) [#20](https://github.com/VIsion-Hub-KR/orca-plus/issues/20) [#21](https://github.com/VIsion-Hub-KR/orca-plus/issues/21) [#23](https://github.com/VIsion-Hub-KR/orca-plus/issues/23) [#27](https://github.com/VIsion-Hub-KR/orca-plus/issues/27) | [#54](https://github.com/VIsion-Hub-KR/orca-plus/pull/54) [#55](https://github.com/VIsion-Hub-KR/orca-plus/pull/55) [#56](https://github.com/VIsion-Hub-KR/orca-plus/pull/56) [#57](https://github.com/VIsion-Hub-KR/orca-plus/pull/57) [#59](https://github.com/VIsion-Hub-KR/orca-plus/pull/59) [#63](https://github.com/VIsion-Hub-KR/orca-plus/pull/63) |
| **도구마다 다른 색** | Claude Code 주황, Codex 초록, 안티그래비티 파랑 | 자동 | zoom.24 | [#32](https://github.com/VIsion-Hub-KR/orca-plus/issues/32) | [#68](https://github.com/VIsion-Hub-KR/orca-plus/pull/68) |
| **배율에 맞는 질문 글자** | 답변을 줄이거나 키우면 질문도 같은 비율로 | 자동 | zoom.21 | [#29](https://github.com/VIsion-Hub-KR/orca-plus/issues/29) | [#65](https://github.com/VIsion-Hub-KR/orca-plus/pull/65) |
| **위·아래 질문으로 이동** | 지금 답변의 질문, 그 앞뒤 질문, 맨 아래로 | ↑ ↓ 버튼 · Alt+G · Alt+B<br>맥 Option+G · Option+B | zoom.23 | [#25](https://github.com/VIsion-Hub-KR/orca-plus/issues/25) [#26](https://github.com/VIsion-Hub-KR/orca-plus/issues/26) [#30](https://github.com/VIsion-Hub-KR/orca-plus/issues/30) [#31](https://github.com/VIsion-Hub-KR/orca-plus/issues/31) | [#61](https://github.com/VIsion-Hub-KR/orca-plus/pull/61) [#62](https://github.com/VIsion-Hub-KR/orca-plus/pull/62) [#66](https://github.com/VIsion-Hub-KR/orca-plus/pull/66) [#67](https://github.com/VIsion-Hub-KR/orca-plus/pull/67) |
| **독을 클릭해 새 창 열기** | Orca+가 맨 앞일 때 클릭할 때마다 새 터미널 창 하나 | 맥만. 독 아이콘 클릭 | zoom.31 | [#105](https://github.com/VIsion-Hub-KR/orca-plus/issues/105) | [#106](https://github.com/VIsion-Hub-KR/orca-plus/pull/106) |
| **공식 Orca를 따라 자동으로 다시 만들기** | 새 버전에 기능을 얹고 시험한 뒤 교체 | 맥에서 직접 빌드할 때만 | zoom.6 | [#6](https://github.com/VIsion-Hub-KR/orca-plus/issues/6) [#10](https://github.com/VIsion-Hub-KR/orca-plus/issues/10) [#13](https://github.com/VIsion-Hub-KR/orca-plus/issues/13) [#28](https://github.com/VIsion-Hub-KR/orca-plus/issues/28) | [#44](https://github.com/VIsion-Hub-KR/orca-plus/pull/44) [#48](https://github.com/VIsion-Hub-KR/orca-plus/pull/48) [#50](https://github.com/VIsion-Hub-KR/orca-plus/pull/50) [#64](https://github.com/VIsion-Hub-KR/orca-plus/pull/64) |
| **Orca+ 안의 AI가 화면 제어** | 같은 앱에서 온 요청만 허용 | `orca computer` | zoom.8 | [#11](https://github.com/VIsion-Hub-KR/orca-plus/issues/11) | [#49](https://github.com/VIsion-Hub-KR/orca-plus/pull/49) |

"판"은 그 기능을 제대로 쓸 수 있게 된 첫 버전입니다. 그 뒤에 고친 내용은 옆의 Issue와 PR에 있습니다.

## 한 칸만 넓히는 방법

터미널에서 글자가 없는 넓은 곳을 클릭하세요. 글자 위에서는 단어나 줄이 선택됩니다.

| 동작 | 결과 |
|---|---|
| 두 번 클릭 | 두 번째 클릭을 놓자마자 폭이 2배로 늘어나기 시작합니다. |
| 세 번 클릭 | 원래 폭의 3배까지 이어서 늘어납니다. |
| 같은 횟수로 다시 클릭 | 넓히기 전의 배치로 돌아갑니다. |
| 선택한 칸의 왼쪽이나 오른쪽 경계선을 한 번 클릭 | 폭을 2배로 늘립니다. 한 번 더 클릭하면 복원됩니다. |

![다섯 칸 중 가운데 칸이 380px에서 761px, 1141px로 넓어집니다](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-109/width.svg)

가운데 칸은 양쪽으로 넓어집니다. 맨 왼쪽 칸은 오른쪽으로만, 맨 오른쪽 칸은 왼쪽으로만 넓어집니다. 옆 칸이 최소 폭에 도달하면 더 늘어나지 않습니다. 위아래로 쌓은 칸은 폭이 함께 바뀌고 높이는 유지됩니다.

경계선을 끌면 원하는 폭으로 직접 조절할 수 있습니다. 모든 칸의 폭을 다시 맞추려면 Windows에서 **Ctrl+Alt+I**, 맥에서 **⌘⌥I**를 누르세요.

## 새로 여는 칸의 글자 비율

Claude Code, Codex, 안티그래비티를 새로 열면 지금 화면의 비율을 따라갑니다. 85%로 줄여 쓰는 중이면 새 칸도 85%로 열립니다. 새 탭, 칸 나누기, 새 창도 같습니다.

![전에는 새 칸만 100%로 열렸고, 이제는 네 칸이 모두 86%입니다](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-111/newpane.svg)

- 칸마다 비율이 다르면 화면에 보이는 칸들이 가장 많이 쓰는 비율을 따릅니다. 같은 수로 갈리면 방금 쓰던 칸을 따릅니다.
- 이미 열려 있던 칸의 비율은 바뀌지 않습니다.
- 앱을 껐다 켜면 모든 칸이 100%에서 다시 시작합니다.

## 단축키

| 동작 | Windows | 맥 |
|---|---|---|
| 좌우 칸을 같은 너비로 | Ctrl+Alt+I | ⌘⌥I |
| 위아래 칸을 같은 높이로 | Ctrl+Alt+O | ⌘⌥O |
| 모든 터미널 확대 · 축소 · 100% | Ctrl+Alt+= · Ctrl+Alt+- · Ctrl+Alt+0 | ⌘⌥+ · ⌘⌥− · ⌘⌥0 |
| 다음 칸 · 이전 칸 | Alt+\` · Alt+Shift+\` | Option+Tab · Option+Shift+Tab |
| 위 질문으로 이동 | Alt+G | Option+G |
| 아래 질문으로 이동. 더 없으면 맨 아래로 | Alt+B | Option+B |

질문 이동 단축키는 AI 칸에서만 듣습니다. \`는 숫자 1 왼쪽 키입니다.

## 색이 뜻하는 것

![금빛은 작업 중, 파란 불빛은 끝남](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-85/glow.jpg)

| 어디 | 색 | 뜻 |
|---|---|---|
| 칸 테두리와 탭 | 금빛 | AI가 답변을 만드는 중 |
| 칸 테두리와 탭 | 파란 불빛 | 답변이 끝났거나 답을 기다림. 이제 내가 쓸 차례 |
| 질문 띠와 원 버튼 | 주황 | Claude Code |
| 질문 띠와 원 버튼 | 초록 | Codex |
| 질문 띠와 원 버튼 | 파랑 | 안티그래비티 |

- 답변이 끝나면 바로 파란 불빛이 켜집니다. AI가 띄워 둔 명령, 하위 에이전트, 다른 칸에 나눠 준 일이 남아 있어도 같습니다.
- ESC로 멈춰도 같습니다. 뒤 명령이 남아 있어도 금빛이 꺼지고 파란 불빛이 켜집니다. zoom.29에서는 이때 불빛이 꺼진 채로 있습니다.
- 뒤 작업이 끝나 AI가 다시 일하면 금빛으로 돌아오고, 답변하면 다시 파란 불빛이 켜집니다.
- 뒤 작업이 남았는지는 탭 이름 앞의 파형 표시로 알 수 있습니다. 공식 Orca에 있는 표시입니다. 다른 칸에서 도는 일은 그 칸의 금빛으로 보입니다.

![뒤에서 테스트가 도는 칸. 전에는 답변이 끝나도 금빛, 이제는 바로 파란 불빛](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-86/answered.jpg)

- zoom.27을 쓰고 있으면 두 불빛의 색이 반대입니다. 새 파일로 다시 설치하면 위 표와 같아집니다.

## 질문 사이를 이동하는 방법

![맨 아래에서 위 질문으로, 다시 아래로 이동하는 다섯 단계](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-30/move.jpg)

## 창을 여러 개 띄우는 방법

맥에서 Orca+가 맨 앞에 있을 때 독 아이콘을 클릭하세요. 맥용 설치 파일에 이 기능이 들어 있습니다.

![다른 앱을 쓰는 중에는 원래 창이 나오고, Orca+가 맨 앞일 때 클릭하면 새 창이 열립니다](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-105/dock.png)

- 앱은 하나입니다. 창만 늘어나므로 대화와 작업공간을 함께 씁니다.
- 새 창은 지금 작업공간의 새 터미널을 담고 열립니다. 열린 작업공간이 없으면 안내만 나옵니다.
- 새 창을 닫으면 그 안의 터미널은 원래 창의 탭으로 돌아갑니다.
- 독 확대를 켜 두었으면 커진 아이콘의 아래쪽을 클릭하세요. 마우스가 독 자리에 있을 때만 새 창을 엽니다.

## 직접 빌드한 앱이 업데이트되는 순서

설치 파일로 설치한 앱에는 해당하지 않습니다. 맥에서 직접 빌드하고 `updater.py`를 등록한 경우입니다.

![공식 Orca 업데이트 뒤 빌드, 시험, 종료 대기, 교체](https://raw.githubusercontent.com/VIsion-Hub-KR/orca-plus/assets/issue-6/update.png)

1. 공식 Orca(`/Applications/Orca.app`)를 새 버전으로 업데이트합니다.
2. 업데이트 도구가 새 소스에 패치를 얹고 빌드합니다.
3. 숨긴 창에서 자동 시험 10종을 실행합니다. 하나라도 실패하면 지금 앱을 그대로 둡니다.
4. Orca+를 종료하면 새 판으로 교체합니다. 앱을 강제로 종료하지 않습니다.
5. 10초쯤 기다렸다가 Orca+를 다시 엽니다. 이전 판은 하나 보관합니다.

버전은 `1.4.322-local.zoom.28`처럼 적습니다. 앞은 공식 Orca의 버전, 뒤는 Orca+의 판입니다.

## 저장소에 있는 것

패치와 시험, 빌드 도구가 있습니다. 설치 파일은 [Releases](https://github.com/VIsion-Hub-KR/orca-plus/releases)에 있습니다.

| 위치 | 내용 |
|---|---|
| `kit/layout-zoom.patch` | 칸 배치, 칸 이동, 전체 배율 |
| `kit/expand-width.patch`, `kit/blank-click.patch`, `kit/instant-width.patch` | 경계선과 빈 곳을 클릭해 바로 확대하고 복원 |
| `kit/finished-glow.patch` | 금빛과 파란 불빛 |
| `kit/question-*.patch` | 질문 띠, 원 버튼, 질문 이동. 좁은 칸과 일반 화면 |
| `kit/windows-*.patch` | Windows 단축키와 알림 이름 |
| `kit/new-pane-zoom.patch` | 새로 여는 칸을 지금 화면 비율에 맞춤 |
| `kit/dock-window.patch` | 독을 클릭해 새 창 열기 |
| `kit/own-updates.patch` | 공식 업데이트가 Orca+를 덮어쓰지 않게 함 |
| `kit/pack-win.mjs` | Windows 설치 파일 만들기. 맥 판과 같은 Electron을 넣고, 풀리지 않는 파일이 없는지 검사 |
| `kit/plus-control.patch` | Orca+ 안의 화면 제어 |
| `kit/*.cjs` | 자동 시험 10종, 화면이 죽지 않는지 보는 점검, 앱 포장 설정 |
| `kit/electron.sh` | 화면이 죽는 Electron 판을 피함 |
| `kit/sign.sh` | 모든 판을 같은 인증서로 서명 |
| `kit/build.sh` | 공식 소스를 받아 패치, 빌드, 시험, 포장 |
| `updater.py` | 공식 버전 감지, 시험 결과 판정, 교체, 되돌리기 |
| `kit.json` | 빌드 파일의 해시 |
| `early/` | Orca+를 만들기 전의 패치와 단축키 도우미. 기록용 |
| `tools/check.py` | 해시, 문법, 패치 형식, 개인정보 검사 |

앱 식별자에는 처음 이름인 `orca-widths`가 남아 있습니다. 열어 둔 탭과 설정을 이어서 쓰기 위해서입니다.

## 직접 빌드하는 방법

> 만든 사람의 Mac(Apple Silicon)에서만 확인했습니다. 다른 Mac에서의 첫 설치는 시험하지 않았습니다.

필요한 것은 공식 Orca 1.4.324, Xcode, Node.js, pnpm, Bun, Rust와 15GB 이상의 빈 공간입니다.

```bash
git clone https://github.com/VIsion-Hub-KR/orca-plus.git
mkdir orca-plus-build && cd orca-plus-build
bash ../orca-plus/kit/build.sh 1.4.324 "$(cd ../orca-plus/kit && pwd)"
```

빌드하기 전에 인증서를 한 번 만들어 두면, 다음 판을 만들어도 macOS가 같은 앱으로 봅니다. 만들지 않으면 임시 서명을 합니다.

```bash
bash ../orca-plus/kit/sign.sh setup
```

인증서와 열쇠는 `~/.local/share/orca-widths-updater/signing`의 별도 키체인에 저장합니다. 로그인 키체인과 시스템 신뢰 설정은 바꾸지 않습니다. 이 폴더를 다른 사람에게 주지 않습니다.

끝나면 `dist/mac-arm64/Orca+.app`이 생깁니다. 자동 교체를 쓰려면 이 앱을 `~/Applications`에 두고, `updater.py`를 5분마다 실행하도록 LaunchAgent에 등록합니다.

## 고칠 때 지키는 순서

1. Issue를 먼저 씁니다.
2. 새 가지에서 `kit/`의 패치와 시험을 함께 고칩니다.
3. `python3 tools/check.py`와 자동 시험을 통과시킵니다.
4. PR에 바꾼 것, 확인한 것, 확인하지 못한 것을 적고 병합합니다.

## 남은 일

- [#34](https://github.com/VIsion-Hub-KR/orca-plus/issues/34) 새 판으로 바꿀 때마다 폴더 접근과 키체인 허용을 다시 묻습니다. zoom.25부터 같은 인증서로 서명합니다. 그다음 판에서 다시 묻지 않는지 확인하고 닫습니다.
- [#36](https://github.com/VIsion-Hub-KR/orca-plus/issues/36) 실제 안티그래비티와 Codex 칸에서 이동 단축키 눌러 보기. 버튼은 확인했습니다.
- [#91](https://github.com/VIsion-Hub-KR/orca-plus/issues/91) Windows에서 덮어 설치하고 처음 켜면 '터미널 문제'가 뜰 수 있습니다. Orca+를 닫고 다시 열면 됩니다.
- [#94](https://github.com/VIsion-Hub-KR/orca-plus/issues/94) Claude Code 칸의 너비나 글자 크기가 바뀌면 질문 띠에서 글자가 빠집니다. Windows에서 확인했습니다.
- [#95](https://github.com/VIsion-Hub-KR/orca-plus/issues/95) 글자 크기를 되돌리면 Claude Code 칸이 옛 대화로 튈 수 있습니다

## 모든 변경 기록

2026-12-20부터의 변경을 모두 적었습니다. 저장소는 2026-12-25에 만들었습니다. 그 전의 변경은 버전별로 보관한 파일과 작업 기록에서 옮겼습니다. 시험에 쓰던 질문 문장은 공개하면서 같은 길이의 다른 문장으로 바꿨습니다.

| 날짜 | 판 | 내용 | 종류 | Issue | PR |
|---|---|---|---|---|---|
| 2026-12-20 | Orca+ 이전 도구 | 탭 그룹 너비를 한 번에 똑같이 맞추기 (⌘⌥I) | 기능 | [#1](https://github.com/VIsion-Hub-KR/orca-plus/issues/1) | [#39](https://github.com/VIsion-Hub-KR/orca-plus/pull/39) |
| 2026-12-20 | Orca+ 이전 도구 | 위아래 탭 그룹 높이도 똑같이 맞추기 (⌘⌥O) | 기능 | [#2](https://github.com/VIsion-Hub-KR/orca-plus/issues/2) | [#40](https://github.com/VIsion-Hub-KR/orca-plus/pull/40) |
| 2026-12-21 | Orca+ 이전 도구 | 보이는 터미널의 글자를 한꺼번에 확대·축소 (⌘⌥+ · ⌘⌥− · ⌘⌥0) | 기능 | [#3](https://github.com/VIsion-Hub-KR/orca-plus/issues/3) | [#41](https://github.com/VIsion-Hub-KR/orca-plus/pull/41) |
| 2026-12-21 | zoom.4~5 | 전체 확대·축소가 칸마다 차례로 바뀌어 5초 가까이 걸립니다 | 버그 | [#4](https://github.com/VIsion-Hub-KR/orca-plus/issues/4) | [#42](https://github.com/VIsion-Hub-KR/orca-plus/pull/42) |
| 2026-12-21 | zoom.6 | 뒤에 가려진 탭과 다른 창은 전체 배율이 바뀌지 않습니다 | 버그 | [#5](https://github.com/VIsion-Hub-KR/orca-plus/issues/5) | [#43](https://github.com/VIsion-Hub-KR/orca-plus/pull/43) |
| 2026-12-21 | zoom.6 | 공식 Orca가 업데이트되면 내 기능을 얹은 앱도 자동으로 다시 만들기 | 기능 | [#6](https://github.com/VIsion-Hub-KR/orca-plus/issues/6) | [#44](https://github.com/VIsion-Hub-KR/orca-plus/pull/44) |
| 2026-12-21 | zoom.6 | 앱 이름을 Orca Widths에서 Orca+로 바꾸기 | 기능 | [#7](https://github.com/VIsion-Hub-KR/orca-plus/issues/7) | [#45](https://github.com/VIsion-Hub-KR/orca-plus/pull/45) |
| 2026-12-22 | zoom.7 | 한글을 조합하는 중이거나 입력란에 있으면 단축키가 듣지 않습니다 | 버그 | [#8](https://github.com/VIsion-Hub-KR/orca-plus/issues/8) | [#46](https://github.com/VIsion-Hub-KR/orca-plus/pull/46) |
| 2026-12-22 | zoom.8 | Option+Tab으로 옆 칸으로 계속 넘어가기 | 기능 | [#9](https://github.com/VIsion-Hub-KR/orca-plus/issues/9) | [#47](https://github.com/VIsion-Hub-KR/orca-plus/pull/47) |
| 2026-12-22 | zoom.8 | Orca+를 종료해도 업데이트가 '종료 대기'에서 멈춥니다 | 버그 | [#10](https://github.com/VIsion-Hub-KR/orca-plus/issues/10) | [#48](https://github.com/VIsion-Hub-KR/orca-plus/pull/48) |
| 2026-12-23 | zoom.8 | Orca+ 안의 AI가 화면 제어를 요청하면 거부됩니다 | 버그 | [#11](https://github.com/VIsion-Hub-KR/orca-plus/issues/11) | [#49](https://github.com/VIsion-Hub-KR/orca-plus/pull/49) |
| 2026-12-23 | 1.4.320 · zoom.8 | 공식 Orca 1.4.320에 맞춰 다시 만들기 | 호환성 | [#12](https://github.com/VIsion-Hub-KR/orca-plus/issues/12) | 코드 변경 없음 |
| 2026-12-23 | zoom.9 | Orca+를 종료하고 바로 다시 열면 새 판으로 바뀌지 않습니다 | 버그 | [#13](https://github.com/VIsion-Hub-KR/orca-plus/issues/13) | [#50](https://github.com/VIsion-Hub-KR/orca-plus/pull/50) |
| 2026-12-23 | zoom.9 | 작업이 끝난 칸을 금빛으로 표시하기 | 기능 | [#14](https://github.com/VIsion-Hub-KR/orca-plus/issues/14) | [#51](https://github.com/VIsion-Hub-KR/orca-plus/pull/51) |
| 2026-12-25 | 1.4.321 · zoom.9 | 공식 Orca 1.4.321에 맞춰 다시 만들기 | 호환성 | [#15](https://github.com/VIsion-Hub-KR/orca-plus/issues/15) | 코드 변경 없음 |
| 2026-12-25 | zoom.10 | 답변이 끝나도 뒤 작업이 돌고 있으면 파란 불빛으로 표시하기 | 기능 | [#16](https://github.com/VIsion-Hub-KR/orca-plus/issues/16) | [#52](https://github.com/VIsion-Hub-KR/orca-plus/pull/52) |
| 2026-12-25 | zoom.11 | 앱을 다시 켠 뒤에는 파란 불빛이 켜지지 않습니다 | 버그 | [#17](https://github.com/VIsion-Hub-KR/orca-plus/issues/17) | [#53](https://github.com/VIsion-Hub-KR/orca-plus/pull/53) |
| 2026-12-25 | zoom.12 | 맨 아래까지 내려도 내 질문이 위에 보이게 하기 | 기능 | [#18](https://github.com/VIsion-Hub-KR/orca-plus/issues/18) | [#54](https://github.com/VIsion-Hub-KR/orca-plus/pull/54) |
| 2026-12-25 | zoom.13 | 긴 질문이 '…'로 잘립니다 | 버그 | [#19](https://github.com/VIsion-Hub-KR/orca-plus/issues/19) | [#55](https://github.com/VIsion-Hub-KR/orca-plus/pull/55) |
| 2026-12-25 | zoom.14 | 질문 글자의 줄 간격이 좁고 자간이 넓습니다 | 버그 | [#20](https://github.com/VIsion-Hub-KR/orca-plus/issues/20) | [#56](https://github.com/VIsion-Hub-KR/orca-plus/pull/56) |
| 2026-12-25 | zoom.15 | 안티그래비티에서도 질문을 위에 띄우기 | 기능 | [#21](https://github.com/VIsion-Hub-KR/orca-plus/issues/21) | [#57](https://github.com/VIsion-Hub-KR/orca-plus/pull/57) |
| 2026-12-25 | zoom.16 | 하위 에이전트가 일하고 있는데 부모 칸이 금빛으로 바뀝니다 | 버그 | [#22](https://github.com/VIsion-Hub-KR/orca-plus/issues/22) | [#58](https://github.com/VIsion-Hub-KR/orca-plus/pull/58) |
| 2026-12-25 | zoom.16 | 안티그래비티 질문에 빈 줄이 있으면 첫 문단만 보입니다 | 버그 | [#23](https://github.com/VIsion-Hub-KR/orca-plus/issues/23) | [#59](https://github.com/VIsion-Hub-KR/orca-plus/pull/59) |
| 2026-12-25 | zoom.17 | ESC로 멈춰도 파란 불빛이 꺼지지 않습니다 | 버그 | [#24](https://github.com/VIsion-Hub-KR/orca-plus/issues/24) | [#60](https://github.com/VIsion-Hub-KR/orca-plus/pull/60) |
| 2026-12-25 | zoom.18 | 답변 아래에서 질문으로 바로 올라가는 버튼 | 기능 | [#25](https://github.com/VIsion-Hub-KR/orca-plus/issues/25) | [#61](https://github.com/VIsion-Hub-KR/orca-plus/pull/61) |
| 2026-12-25 | zoom.19 | 질문 이동 버튼이 도구마다 다르게 동작합니다 | 버그 | [#26](https://github.com/VIsion-Hub-KR/orca-plus/issues/26) | [#62](https://github.com/VIsion-Hub-KR/orca-plus/pull/62) |
| 2026-12-25 | zoom.20 | 질문과 답변이 붙어 보이고, 버튼이 오른쪽 끝에 있지 않습니다 | 버그 | [#27](https://github.com/VIsion-Hub-KR/orca-plus/issues/27) | [#63](https://github.com/VIsion-Hub-KR/orca-plus/pull/63) |
| 2026-12-25 | zoom.20 | 컴퓨터가 바쁘면 준비된 새 판을 버립니다 | 버그 | [#28](https://github.com/VIsion-Hub-KR/orca-plus/issues/28) | [#64](https://github.com/VIsion-Hub-KR/orca-plus/pull/64) |
| 2026-12-25 | zoom.21 | 배율을 줄여도 질문 글자는 그대로입니다 | 버그 | [#29](https://github.com/VIsion-Hub-KR/orca-plus/issues/29) | [#65](https://github.com/VIsion-Hub-KR/orca-plus/pull/65) |
| 2026-12-25 | zoom.22 | 위·아래 질문으로 가는 원 버튼 두 개 | 기능 | [#30](https://github.com/VIsion-Hub-KR/orca-plus/issues/30) | [#66](https://github.com/VIsion-Hub-KR/orca-plus/pull/66) |
| 2026-12-25 | zoom.23 | 질문 이동 단축키 Option+G · Option+B | 기능 | [#31](https://github.com/VIsion-Hub-KR/orca-plus/issues/31) | [#67](https://github.com/VIsion-Hub-KR/orca-plus/pull/67) |
| 2026-12-25 | zoom.24 | 도구마다 다른 색으로 질문 띠 구분하기 | 기능 | [#32](https://github.com/VIsion-Hub-KR/orca-plus/issues/32) | [#68](https://github.com/VIsion-Hub-KR/orca-plus/pull/68) |
| 2026-12-25 | zoom.25 | 모든 판을 같은 인증서로 서명 | 버그 | [#34](https://github.com/VIsion-Hub-KR/orca-plus/issues/34) | [#74](https://github.com/VIsion-Hub-KR/orca-plus/pull/74) |
| 2026-12-25 | 저장소 | README와 Issue·PR 양식 만들기 | 문서 | [#33](https://github.com/VIsion-Hub-KR/orca-plus/issues/33) | 코드 변경 없음 |
| 2026-12-25 | 1.4.322 · zoom.27 | Windows에서도 Orca+ 쓰기 | 기능 | [#75](https://github.com/VIsion-Hub-KR/orca-plus/issues/75) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-25 | 1.4.322 · zoom.27 | 공식 Orca 1.4.322에 맞춰 다시 만들기 | 호환성 | [#76](https://github.com/VIsion-Hub-KR/orca-plus/issues/76) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-25 | 1.4.322 · zoom.27 | 개발 중인 공식 소스에는 화면 제어 패치가 맞지 않습니다 | 호환성 | [#35](https://github.com/VIsion-Hub-KR/orca-plus/issues/35) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-25 | 1.4.322 · zoom.27 | 공식 Orca의 업데이트가 Orca+를 덮어쓸 수 있습니다 | 버그 | [#77](https://github.com/VIsion-Hub-KR/orca-plus/issues/77) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-25 | 1.4.322 · zoom.27 | 칸을 좁히면 질문 띠에 옛 글자가 섞이거나 잘립니다 | 버그 | [#78](https://github.com/VIsion-Hub-KR/orca-plus/issues/78) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-25 | 1.4.322 · zoom.27 | Claude Code를 일반 화면으로 쓰면 질문 띠와 버튼이 나오지 않습니다 | 버그 | [#79](https://github.com/VIsion-Hub-KR/orca-plus/issues/79) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-25 | 1.4.322 · zoom.27 | 앱을 꺼 둔 사이에 끝난 칸이 다시 켜도 파란빛으로 남습니다 | 버그 | [#80](https://github.com/VIsion-Hub-KR/orca-plus/issues/80) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-26 | 1.4.322 · zoom.27 | 설치 파일 배포하기 (Windows · 맥) | 기능 | [#81](https://github.com/VIsion-Hub-KR/orca-plus/issues/81) | [#82](https://github.com/VIsion-Hub-KR/orca-plus/pull/82) |
| 2026-12-26 | 1.4.322 · zoom.27 | 브라우저가 설치 파일을 막을 때 누를 곳 알리기 | 문서 | [#83](https://github.com/VIsion-Hub-KR/orca-plus/issues/83) | [#84](https://github.com/VIsion-Hub-KR/orca-plus/pull/84) |
| 2026-12-26 | 1.4.322 · zoom.28 | 작업 중은 금빛, 끝나면 파란빛으로 바꾸기 | 기능 | [#85](https://github.com/VIsion-Hub-KR/orca-plus/issues/85) | [#87](https://github.com/VIsion-Hub-KR/orca-plus/pull/87) |
| 2026-12-26 | 1.4.322 · zoom.29 | 답변이 끝나면 뒤 작업이 남아 있어도 바로 파란빛 켜기 | 기능 | [#86](https://github.com/VIsion-Hub-KR/orca-plus/issues/86) | [#88](https://github.com/VIsion-Hub-KR/orca-plus/pull/88) |
| 2026-12-26 | 1.4.322 · zoom.29 | 새 설치 파일 공개하고 받기 링크 바꾸기 | 문서 | [#89](https://github.com/VIsion-Hub-KR/orca-plus/issues/89) | [#90](https://github.com/VIsion-Hub-KR/orca-plus/pull/90) |
| 2026-12-27 | 1.4.324 · zoom.30 | 공식 Orca 1.4.324에 맞춰 다시 만들기 | 호환성 | [#98](https://github.com/VIsion-Hub-KR/orca-plus/issues/98) | [#99](https://github.com/VIsion-Hub-KR/orca-plus/pull/99) |
| 2026-12-27 | 1.4.324 · zoom.30 | ESC로 멈춘 칸의 불빛이 뒤 작업이 있을 때와 없을 때 다릅니다 | 버그 | [#92](https://github.com/VIsion-Hub-KR/orca-plus/issues/92) | [#99](https://github.com/VIsion-Hub-KR/orca-plus/pull/99) |
| 2026-12-28 | 1.4.324 · zoom.30 | Windows 설치 파일도 화면이 죽지 않는 Electron으로 묶기 | 호환성 | [#100](https://github.com/VIsion-Hub-KR/orca-plus/issues/100) | [#102](https://github.com/VIsion-Hub-KR/orca-plus/pull/102) |
| 2026-12-28 | 1.4.324 · zoom.30 | Windows에 설치하면 ARM용 파일 7개가 빠집니다 | 버그 | [#101](https://github.com/VIsion-Hub-KR/orca-plus/issues/101) | [#102](https://github.com/VIsion-Hub-KR/orca-plus/pull/102) |
| 2026-12-28 | 1.4.324 · zoom.30 | zoom.30 설치 파일 공개하고 받기 링크 바꾸기 | 문서 | [#103](https://github.com/VIsion-Hub-KR/orca-plus/issues/103) | [#104](https://github.com/VIsion-Hub-KR/orca-plus/pull/104) |
| 2026-12-28 | 1.4.324 · zoom.31 | 독 아이콘을 클릭하면 새 창 열기 (맥) | 기능 | [#105](https://github.com/VIsion-Hub-KR/orca-plus/issues/105) | [#106](https://github.com/VIsion-Hub-KR/orca-plus/pull/106) |
| 2026-12-28 | 1.4.324 · zoom.31 | 껐다 켜도 새 판으로 바뀌지 않을 때가 있음 | 버그 | [#107](https://github.com/VIsion-Hub-KR/orca-plus/issues/107) | [#108](https://github.com/VIsion-Hub-KR/orca-plus/pull/108) |
| 2026-12-29 | 1.4.324 · zoom.34 | 터미널 빈 곳을 클릭해 한 칸만 바로 2배·3배로 넓히기 | 기능 | [#109](https://github.com/VIsion-Hub-KR/orca-plus/issues/109) | [#110](https://github.com/VIsion-Hub-KR/orca-plus/pull/110) |
| 2026-12-31 | 1.4.324 · zoom.35 | 새로 여는 칸을 지금 화면 비율에 맞추기 | 기능 | [#111](https://github.com/VIsion-Hub-KR/orca-plus/issues/111) | [#112](https://github.com/VIsion-Hub-KR/orca-plus/pull/112) |
| 2026-12-31 | 1.4.324 · zoom.35 | zoom.35 설치 파일 공개하고 받기 링크 바꾸기 | 문서 | [#113](https://github.com/VIsion-Hub-KR/orca-plus/issues/113) | [#114](https://github.com/VIsion-Hub-KR/orca-plus/pull/114) |

zoom.27까지는 색이 반대였습니다. 위 기록의 색 이름은 그때의 색입니다.

zoom.13~19, 21, 22는 따로 설치하지 않고 다음 판에 합쳤습니다. zoom.12 뒤에 설치한 판은 zoom.20, 23, 24입니다. zoom.26은 배포하지 않고 zoom.27에 합쳤습니다. zoom.28도 배포하지 않고 zoom.29에 합쳤습니다.

## 라이선스와 관계

- [Orca](https://github.com/stablyai/orca)는 Lovecast Inc.가 만든 MIT 라이선스 소프트웨어입니다. 이 저장소의 패치는 그 소스를 고칩니다. 저작권 표시는 [LICENSE](LICENSE)에 있습니다.
- Orca+는 Vision Hub가 따로 만든 비공식 변경판입니다. Lovecast Inc., Anthropic, OpenAI, Google과 관계가 없습니다.

## 작업로그

<toggle>

**zoom.35 · 2026.12.31.(목) · 새 칸도 지금 비율로**

- 새로 여는 칸이 화면의 글자 비율을 따라가는 기능과 그림을 넣었습니다.
- 자동 시험이 10종이 됐습니다.
- Windows와 맥의 받기 링크를 zoom.35로 바꿨습니다.
</toggle>

<toggle>

**zoom.34 · 2026.12.29.(화) · 한 칸만 넓히기**

- 클릭 횟수에 따른 확대와 복원 방법을 그림과 함께 넣었습니다.
- Windows와 맥의 받기 링크를 zoom.34로 바꿨습니다.
- 맥 독 아이콘으로 새 창을 여는 방법과 자동 시험 9종을 반영했습니다.
</toggle>

<toggle>

**zoom.31 · 2026.12.28.(월) · 독을 클릭해 새 창 열기**

- Orca+가 맨 앞일 때 독을 클릭하면 새 창이 열립니다. 그림과 쓰는 법을 넣었습니다.
- 받기 링크는 zoom.30 그대로입니다.
- 새 판이 준비되면 언제 껐다 켜도 교체되도록 고쳤습니다.
</toggle>

<toggle>

**zoom.30 · 2026.12.28.(월) · 설치 파일 공개**

- Windows와 맥 설치 파일을 공개하고 받기 링크를 zoom.30으로 바꿨습니다.
</toggle>

<toggle>

**zoom.30 · 2026.12.28.(월) · Windows 설치 파일 묶는 방법**

- Windows 판도 화면이 죽지 않는 Electron 45.8.0으로 묶습니다.
- 설치할 때 ARM용 파일이 빠지던 문제를 고쳤습니다.
- 받기 링크는 zoom.29 그대로입니다.
</toggle>

<toggle>

**zoom.30 · 2026.12.27.(일) · 공식 1.4.324와 ESC 불빛**

- 공식 Orca 1.4.324에 맞췄습니다. 화면이 죽는 Electron 판을 피합니다.
- ESC로 멈춘 칸도 뒤 명령과 관계없이 파란 불빛이 켜집니다.
- 받기 링크는 zoom.29 그대로입니다.
</toggle>

<toggle>

**zoom.29 · 2026.12.26.(토) · 답변이 끝나면 바로 파란 불빛**

- 답변 뒤에 남은 작업은 금빛을 붙잡지 않습니다. 색 안내와 그림을 고쳤습니다.
- 설치 파일을 공개하고 받기 링크를 zoom.29로 바꿨습니다.
</toggle>

<toggle>

**zoom.28 · 2026.12.26.(토) · 불빛 색 맞바꾸기**

- 작업 중은 금빛, 끝나면 파란 불빛으로 바꾸고 그림을 새로 넣었습니다.
- 지금 받을 수 있는 zoom.27은 색이 반대라고 적었습니다.
</toggle>

<toggle>

**zoom.27 · 2026.12.26.(토) · 내려받기와 Windows**

- 맨 위에 내려받기와 설치 방법을 넣었습니다.
- 브라우저가 파일을 막을 때 누를 곳을 그림으로 넣었습니다.
- Windows 단축키와 이번 판의 변경을 적었습니다.
</toggle>

<toggle>

**zoom.25 · 2026.12.25.(금) · 고정 서명**

- 인증서를 만드는 방법과 저장 위치를 적었습니다.
</toggle>

<toggle>

**zoom.24 · 2026.12.25.(금) · README 작성**

- 기능 표, 단축키, 색, 업데이트 순서, 모든 변경 기록을 적었습니다.
</toggle>
