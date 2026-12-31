# 07 — Deploy Beta na Hostinger, Web App (`/app`) e Geração de APK Android

Este guia documenta como o ecossistema **MyKids Beta** está estruturado no servidor Hostinger (`https://mykids.dfilitto.com.br`), como publicar atualizações e como gerar o arquivo **`.apk` Android** instalável para testes em família.

---

## 1. Estrutura de URLs em Produção (`mykids.dfilitto.com.br`)

| URL | Conteúdo | Origem no Monorepo |
|---|---|---|
| `https://mykids.dfilitto.com.br/` | **Landing Page Beta** (apresentação, selo Beta Teste, status ao vivo da API, guia rápido e download do APK) | `backend/index.html` |
| `https://mykids.dfilitto.com.br/app/` | **App MyKids Web** (mesmo código React Native + Expo rodando 24h em navegadores mobile/desktop) | `mobile/` exportado para `backend/app/` |
| `https://mykids.dfilitto.com.br/downloads/mykids-beta.apk` | **Download direto do APK Android Beta** | `backend/downloads/mykids-beta.apk` + `release.json` |
| `https://mykids.dfilitto.com.br/api/v1/*` | **API REST PHP 8+ / MySQL** | `backend/public/index.php` |

---

## 2. Como Atualizar a Versão Web (`/app`) e Subir Tudo na Hostinger

A partir da raiz do projeto:

```powershell
# 1. Gera o build Web do app Expo apontando para /app
cd mobile
npm run build:web-hostinger
cd ..

# 2. Envia Landing Page, App Web (/app), Downloads e API PHP via FTP
php backend/scripts/deploy_ftp.php
```

> O script `deploy_ftp.php` utiliza as credenciais locais de `backend/.deploy.env` (arquivo ignorado pelo Git).

---

## 3. Como Gerar e Publicar o APK Android (Expo EAS Build)

O projeto mobile já está configurado em [mobile/eas.json](../mobile/eas.json) com o perfil `preview` configurado para gerar um **`.apk` instalável** (`"buildType": "apk"`) conectado à API de produção (`https://mykids.dfilitto.com.br/api/v1`).

### Passo a passo (gratuito na nuvem da Expo):

1. Crie ou acesse uma conta gratuita em https://expo.dev.
2. Na pasta `mobile/`, faça login no EAS CLI:
   ```powershell
   cd mobile
   npx eas-cli login
   ```
3. Inicie a geração do APK na nuvem (primeira vez pode perguntar se deseja criar o projeto EAS e gerar a Android Keystore automaticamente — responda **Yes**):
   ```powershell
   npm run build:apk
   ```
4. Ao finalizar o build (~5 a 10 min), a Expo exibirá o link de download do `.apk`.
5. Baixe o arquivo gerado, salve-o localmente em:
   ```text
   backend/downloads/mykids-beta.apk
   ```
6. Atualize `apk_available: true`, `apk_size_mb` e `updated_at` em [backend/downloads/release.json](../backend/downloads/release.json).
7. Envie para a Hostinger:
   ```powershell
   php backend/scripts/deploy_ftp.php
   ```
8. Automaticamente, a Landing Page (`https://mykids.dfilitto.com.br/`) detectará o arquivo `.apk` via `HEAD` e ativará o botão **"📱 Baixar APK Android"** para qualquer pessoa da família instalar!

---

## 4. Cron Job na Hostinger (Exclusão de Fotos após 15 Dias)

No **hPanel da Hostinger → Avançado → Cron Jobs**, adicione uma tarefa diária às 03:00 (`0 3 * * *`) do tipo **PHP**:

```bash
/usr/bin/php /home/u898044484/domains/dfilitto.com.br/public_html/mykids/cron/cleanup_photos.php
```

> Lembre-se: as fotos já são apagadas **imediatamente** no momento em que o responsável aprova ou reprova a tarefa. Este Cron Job atua como garantia extra para limpar fotos de tarefas que fiquem pendentes sem revisão por mais de 15 dias.
