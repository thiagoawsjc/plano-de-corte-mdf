# Marcenaria 3D

App web para montar projetos de marcenaria: cadastro de clientes, módulos em 3D, plano de corte, orçamento e PDF com a imagem 3D.

Abra `marcenaria/index.html` (no GitHub Pages: `/plano-de-corte-mdf/marcenaria/`). Os dados ficam guardados no navegador do aparelho. Use "Salvar cópia dos dados" na tela Clientes para fazer backup.

- **Clientes**: cadastro, projetos por cliente e projeto rápido.
- **Módulos**: balcão, aéreo, armário alto, guarda-roupa e gaveteiro. Medidas digitadas em mm. Em cada módulo: estrutura (laterais por fora ou base e tampo por fora), fixação, fundo (sobreposto ou embutido, ou sem fundo), base (pés ou rodapé), tamponamento (chapa inteira, sarrafo ou automático), acabamento amadeirado e puxadores.
- **3D**: toque para selecionar, arraste com um dedo para mover o módulo, pinça para zoom, arraste no vazio para girar.
- **Plano de corte** e **Orçamento**: chapas 15 mm e 6 mm, fita de borda, parafusos e fixadores, ferragens e mão de obra, com preços editáveis (os iniciais são de exemplo).
- **PDF**: orçamento com imagem 3D e, se quiser, o plano de corte.

Arquivos: `model.js` (peças, plano de corte, orçamento), `view3d.js` (3D e toque), `pdf.js`, `app.js` (telas).

## Login com Google e ambiente

- Entrar com Google sincroniza clientes e projetos entre celular e computador (usa o mesmo projeto Firebase do app de plano de corte). Sem login, tudo fica salvo só neste aparelho.
- O ambiente (paredes, piso, janelas e portas, tudo em mm) fica em "Ambiente" na tela Módulos. O tamponamento automático considera as paredes marcadas, e o 3D avisa quando um módulo cobre uma janela ou porta.
