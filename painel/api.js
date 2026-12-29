export async function pedir(rota, dados) {
  let resposta;
  try {
    resposta = await fetch(`/api/${rota}`, {
      method: dados ? 'POST' : 'GET',
      headers: { 'x-painel': '1', 'content-type': 'application/json' },
      body: dados && JSON.stringify(dados),
    });
  } catch {
    throw new Error('O painel foi fechado. Abra o "Abrir painel" de novo e tente outra vez.');
  }
  const conteudo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(conteudo.erro || 'Não deu certo. Tente de novo.');
  return conteudo;
}
