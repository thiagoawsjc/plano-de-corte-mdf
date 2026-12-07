# Plano de Corte MDF

App web para montar o estoque de chapas, cadastrar as peças e gerar o melhor plano de corte, com exportação em PNG e PDF.

**Endereço:** https://thiagoawsjc.github.io/plano-de-corte-mdf/

Sem login, o trabalho fica guardado no navegador do aparelho.

## Entrar com Google (salvar projetos na conta)

O botão **Entrar com Google** aparece depois de configurar um projeto Firebase (gratuito):

1. Acesse https://console.firebase.google.com e crie um projeto.
2. Em **Authentication > Sign-in method**, ative o provedor **Google**.
3. Em **Authentication > Settings > Authorized domains**, adicione `thiagoawsjc.github.io`.
4. Em **Firestore Database**, crie o banco e, na aba **Regras**, cole o conteúdo de `firestore.rules`.
5. Em **Configurações do projeto > Seus apps**, adicione um app **Web** e copie `apiKey`, `authDomain`, `projectId` e `appId` para `firebase-config.js`.
6. (Opcional) Em `firebase-config.js`, coloque seu e-mail em `ALLOWED_EMAILS` para só a sua conta usar o salvamento.

A chave `apiKey` do Firebase pode ficar pública; quem protege os dados são as regras do Firestore (cada conta só vê os próprios projetos).
