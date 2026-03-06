$WshShell = New-Object -comObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("C:\Users\iskar\Desktop\Транскрибатор 2026.lnk")

$Shortcut.TargetPath = "C:\Users\iskar\Desktop\ANTIGRAVITY\Transcribator\my-app\start.bat"
$Shortcut.WorkingDirectory = "C:\Users\iskar\Desktop\ANTIGRAVITY\Transcribator\my-app"
$Shortcut.WindowStyle = 7
$Shortcut.IconLocation = "shell32.dll,136"
$Shortcut.Description = "Запуск локального сервера и открытие Транскрибатора в Edge"
$Shortcut.Save()
