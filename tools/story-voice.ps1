param([string]$Work = [System.IO.Path]::GetTempPath())
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$talk=New-Object System.Speech.Synthesis.SpeechSynthesizer
$talk.SelectVoice('Microsoft Kangkang')
$lines=[ordered]@{
  'night-dock'='我认得这声音。冷链车倒车时，就会响这三声。你听，最后一声是哑的。'
  'night-slip'='今晚送饭的司机也提过，七号厂突然要加一趟车。厨房的保温箱上，还贴着他的送货单。'
  'night-both'='我把单子拍下来了。你去找她，我在家守着电台。饭带上，别空着肚子。'
  'night-safe'='大肥鱼，听得见吗？别急着回话。你们两个，都要平安回来。'
}
$bank=[ordered]@{}
try {
  foreach($id in $lines.Keys) {
    $wave=Join-Path $Work "$id.wav"
    $mp=Join-Path $Work "$id.mp3"
    $talk.SetOutputToWaveFile($wave)
    $talk.Speak($lines[$id])
    $talk.SetOutputToNull()
    & ffmpeg -v error -y -i $wave -af 'aresample=24000,asetrate=20700,aresample=22050,atempo=1.14,highpass=f=68,lowpass=f=7200' -b:a 64k $mp
    if($LASTEXITCODE){throw 'ffmpeg failed'}
    $bank[$id]=[Convert]::ToBase64String([IO.File]::ReadAllBytes($mp))
  }
} finally {$talk.Dispose()}
$out=Join-Path $PSScriptRoot '../assets/sfx/story-act1-bank.js'
[IO.File]::WriteAllText($out, "/* Temporary male Mandarin TTS, Microsoft Kangkang. */`nwindow.FISH_VOICE_BANK=Object.assign(window.FISH_VOICE_BANK||{}," + ($bank | ConvertTo-Json -Compress) + ");", [Text.UTF8Encoding]::new($false))
