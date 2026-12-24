@echo off
rem Runs every local check and writes one log per step to .verify\ (git-ignored).
rem Usage: scripts\verify.cmd
if not exist .verify mkdir .verify
if exist .verify\done.txt del .verify\done.txt
call node_modules\.bin\tsc.cmd --noEmit > .verify\typecheck.log 2>&1 && (echo RESULT=PASS>> .verify\typecheck.log) || (echo RESULT=FAIL>> .verify\typecheck.log)
call node_modules\.bin\eslint.cmd . --max-warnings 0 > .verify\lint.log 2>&1 && (echo RESULT=PASS>> .verify\lint.log) || (echo RESULT=FAIL>> .verify\lint.log)
call node_modules\.bin\vitest.cmd run > .verify\test.log 2>&1 && (echo RESULT=PASS>> .verify\test.log) || (echo RESULT=FAIL>> .verify\test.log)
call node scripts\generate-icons.mjs > .verify\icons.log 2>&1 && (echo RESULT=PASS>> .verify\icons.log) || (echo RESULT=FAIL>> .verify\icons.log)
call node_modules\.bin\vite.cmd build > .verify\build.log 2>&1 && (echo RESULT=PASS>> .verify\build.log) || (echo RESULT=FAIL>> .verify\build.log)
echo DONE> .verify\done.txt
