$ErrorActionPreference = "Stop"

# Create Root Directory
$RootDir = "Luna"
New-Item -ItemType Directory -Force -Path $RootDir | Out-Null
Set-Location $RootDir

# Root package.json
$RootPackageJson = @"
{
  "name": "luna-desktop-assistant",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "concurrently \"npm run dev -w frontend\" \"npm run dev -w backend\" \"npm run dev -w electron\"",
    "build": "npm run build --workspaces --if-present"
  },
  "devDependencies": {
    "concurrently": "^8.2.2",
    "typescript": "^5.2.2",
    "ts-node": "^10.9.1"
  },
  "dependencies": {
    "dotenv": "^16.3.1"
  }
}
"@
Set-Content -Path "package.json" -Value $RootPackageJson

# Root .env
Set-Content -Path ".env" -Value "PORT=3000`nOLLAMA_HOST=http://localhost:11434"

# Create Directories
New-Item -ItemType Directory -Force -Path "apps/backend" | Out-Null
New-Item -ItemType Directory -Force -Path "apps/electron" | Out-Null
New-Item -ItemType Directory -Force -Path "packages/shared" | Out-Null
New-Item -ItemType Directory -Force -Path "packages/database" | Out-Null

# Initialize Frontend with Vite
Write-Host "Scaffolding Frontend with Vite..."
# Using npx to create vite app in non-interactive mode
npx -y create-vite@latest ./apps/frontend --template react-ts

# Backend package.json
$BackendPackageJson = @"
{
  "name": "backend",
  "version": "1.0.0",
  "private": true,
  "main": "src/index.ts",
  "scripts": {
    "dev": "ts-node src/index.ts"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "ollama": "^0.5.0",
    "fuse.js": "^7.0.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/cors": "^2.8.17"
  }
}
"@
Set-Content -Path "apps/backend/package.json" -Value $BackendPackageJson
New-Item -ItemType Directory -Force -Path "apps/backend/src" | Out-Null
Set-Content -Path "apps/backend/src/index.ts" -Value "console.log('Backend starting...');"

# Electron package.json
$ElectronPackageJson = @"
{
  "name": "electron-app",
  "version": "1.0.0",
  "private": true,
  "main": "dist/main.js",
  "scripts": {
    "dev": "electron ."
  },
  "dependencies": {
    "electron-is-dev": "^2.0.0"
  },
  "devDependencies": {
    "electron": "^28.1.0",
    "electron-builder": "^24.9.1"
  }
}
"@
Set-Content -Path "apps/electron/package.json" -Value $ElectronPackageJson
New-Item -ItemType Directory -Force -Path "apps/electron/src" | Out-Null
Set-Content -Path "apps/electron/src/main.ts" -Value "console.log('Electron starting...');"

# Shared package.json
$SharedPackageJson = @"
{
  "name": "shared",
  "version": "1.0.0",
  "private": true,
  "main": "index.ts"
}
"@
Set-Content -Path "packages/shared/package.json" -Value $SharedPackageJson
Set-Content -Path "packages/shared/index.ts" -Value "// Shared types"

# Database package.json
$DatabasePackageJson = @"
{
  "name": "database",
  "version": "1.0.0",
  "private": true,
  "main": "index.ts",
  "dependencies": {
    "sqlite3": "^5.1.7",
    "drizzle-orm": "^0.29.3"
  },
  "devDependencies": {
    "drizzle-kit": "^0.20.13"
  }
}
"@
Set-Content -Path "packages/database/package.json" -Value $DatabasePackageJson
Set-Content -Path "packages/database/index.ts" -Value "// DB Schema"

Write-Host "Initialization complete. Run 'npm install' inside the Luna directory."
