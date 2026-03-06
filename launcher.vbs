Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Get current script directory assuming it's in the my-app folder
scriptPath = fso.GetParentFolderName(WScript.ScriptFullName)

' Command to start Next.js dev server invisibly
' The server stays running until the process is manually killed or the PC restarts
WshShell.Run "cmd /c ""$env:PATH += ';C:\Program Files\nodejs'; cd /d """ & scriptPath & """ && npm run dev""", 0

' Wait a 3 seconds for the server to compile and start
WScript.Sleep 3000

' Open Microsoft Edge to localhost:3001
WshShell.Run "msedge http://localhost:3001", 1
