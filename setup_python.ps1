# PowerShell Script to download and set up a portable Python environment

$PythonVersion = "3.11.9"
$ZipFile = "python-$PythonVersion-embed-amd64.zip"
$DownloadUrl = "https://www.python.org/ftp/python/$PythonVersion/$ZipFile"
$InstallDir = Join-Path $PSScriptRoot "python-embed"
$ZipPath = Join-Path $PSScriptRoot $ZipFile

Write-Host "Creating installation directory: $InstallDir"
if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir | Out-Null
}

Write-Host "Downloading Python $PythonVersion embeddable zip from $DownloadUrl..."
Invoke-WebRequest -Uri $DownloadUrl -OutFile $ZipPath

Write-Host "Extracting Python zip to $InstallDir..."
Expand-Archive -Path $ZipPath -DestinationPath $InstallDir -Force
Remove-Item $ZipPath

# Crucial step: Enable site-packages in the embeddable environment
# By default, embeddable Python ignores site-packages unless 'import site' is uncommented in python311._pth
$PthFile = Join-Path $InstallDir "python311._pth"
if (Test-Path $PthFile) {
    Write-Host "Configuring $PthFile to enable site-packages..."
    $Content = Get-Content $PthFile
    $NewContent = $Content | ForEach-Object {
        if ($_ -eq "#import site") {
            "import site"
        } else {
            $_
        }
    }
    $NewContent | Set-Content $PthFile
}

Write-Host "Downloading get-pip.py..."
$GetPipUrl = "https://bootstrap.pypa.io/get-pip.py"
$GetPipPath = Join-Path $PSScriptRoot "get-pip.py"
Invoke-WebRequest -Uri $GetPipUrl -OutFile $GetPipPath

Write-Host "Installing pip..."
$PythonExe = Join-Path $InstallDir "python.exe"
& $PythonExe $GetPipPath --no-warn-script-location

Remove-Item $GetPipPath

# Verify pip
$PipExe = Join-Path $InstallDir "Scripts\pip.exe"
if (Test-Path $PipExe) {
    Write-Host "pip installed successfully!"
    Write-Host "Installing requirements from requirements.txt..."
    $ReqPath = Join-Path $PSScriptRoot "ml-service\requirements.txt"
    if (Test-Path $ReqPath) {
        & $PipExe install -r $ReqPath
    } else {
        Write-Host "requirements.txt not found at $ReqPath"
    }
} else {
    Write-Error "Failed to install pip!"
}
