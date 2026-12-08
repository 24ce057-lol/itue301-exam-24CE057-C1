# Start the configured database connection (Atlas or an existing local service).
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$usesLocalMongo = Select-String -LiteralPath '.env' -Pattern '^MONGO_URI=mongodb://(127\.0\.0\.1|localhost)' -Quiet
if ($usesLocalMongo) {
    $mongoService = Get-Service -Name MongoDB -ErrorAction SilentlyContinue
    if ($mongoService -and $mongoService.Status -ne 'Running') {
        Start-Service -Name MongoDB
    }
}
node -e "require('dotenv').config({quiet:true});require('mongoose').connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:3000}).then(async()=>{console.log('MongoDB connected');await require('mongoose').disconnect()}).catch(e=>{console.error(e.message);process.exit(1)})"
if ($LASTEXITCODE -ne 0) { throw 'The configured MongoDB connection failed. For Atlas, check connectivity, database credentials and the current IP access list.' }
npm run seed
if ($LASTEXITCODE -ne 0) { throw 'Database seed failed.' }
npm start
