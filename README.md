# Clínica Odonto Sorriso – Next.js + Postgres (Vercel)

## Publicar
1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel: Add New Project, importe o repositório (framework: Next.js).
3. No projeto, aba Storage (ou Integrations): conecte um banco Neon Postgres. A variável DATABASE_URL é criada sozinha. Se usar outro Neon, copie a connection string.
4. Em Settings > Environment Variables, crie:
   - ADMIN_PASSWORD: senha forte do painel
   - SESSION_SECRET: texto aleatório longo (ex.: openssl rand -hex 32)
5. Deploy. As tabelas e os dados de exemplo são criados automaticamente na primeira requisição.
6. Em Settings > Domains, adicione o domínio da clínica.

## Rodar local
```
cp .env.example .env.local   # preencha os valores
npm install && npm run dev
```
Site: localhost:3000 · Painel: localhost:3000/admin

## Estrutura
- public/index.html: site e agendamento
- public/admin.html: painel (/admin)
- app/api/[...path]/route.js: toda a API
- lib/db.js: conexão, tabelas e índice único que impede horário duplicado

## Antes de entrar no ar
- Trocar nome, endereço, telefone, NUM (WhatsApp) e logo em public/index.html
- Política de privacidade (LGPD) com link no formulário
- Ativar limite de requisições no Vercel Firewall para /api/appointments
- Plano Pro da Vercel para uso comercial (confirme os termos atuais)
