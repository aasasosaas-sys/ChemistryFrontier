@echo off
rem プロジェクト同梱のポータブルNode.jsでnpmを実行する (例: cf.cmd run dev)
set "PATH=%~dp0tools\node;%PATH%"
call npm %*
