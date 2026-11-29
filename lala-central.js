/* ============================================================
   LALÁ CENTRAL — CATÁLOGO COMERCIAL DE KITS
   Caminho independente: lala/catalogoKits/{id}
   ============================================================ */

(function () {
  "use strict";

  const PATH = "lala/catalogoKits";
  const $ = id => document.getElementById(id);

  let kits = [];
  let listenerRef = null;
  let listenerAtivo = false;
  let imagemBase64 = "";
  let estoqueSelecionado = new Set();

  function dbAtual() {
    return window.State && window.State.db
      ? window.State.db
      : null;
  }

  function mostrarStatus(msg, erro) {
    const el = $("lala-kit-status");
    if (!el) return;

    el.textContent = msg || "";
    el.classList.toggle("erro", !!erro);
  }

  function moeda(valor) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL"
    }).format(Number(valor) || 0);
  }

  function normalizar(texto) {
    return String(texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function abrirPainel() {
    const grade = $("tp-lala-cards-treinamento");
    const editor = $("tp-lala-editor");
    const painel = $("tp-lala-catalogo-kits");

    if (grade) grade.hidden = true;
    if (editor) editor.hidden = true;
    if (painel) painel.hidden = false;

    limparFormulario();
    renderizarEstoque();
    iniciarListener();

    painel?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  function voltarTreinamentos() {
    const grade = $("tp-lala-cards-treinamento");
    const painel = $("tp-lala-catalogo-kits");

    if (painel) painel.hidden = true;
    if (grade) grade.hidden = false;
  }

  function iniciarListener() {
    const db = dbAtual();

    if (!db) {
      mostrarStatus(
        "Firebase ainda não está disponível. Entre novamente no sistema.",
        true
      );
      return;
    }

    if (listenerAtivo) return;

    listenerRef = db.ref(PATH);

    listenerRef.on("value", snap => {
      const dados = snap.val() || {};

      kits = Object.keys(dados)
        .map(id => ({ id, ...dados[id] }))
        .filter(item => item && typeof item === "object")
        .sort((a, b) =>
          String(a.nome || "").localeCompare(
            String(b.nome || ""),
            "pt-BR"
          )
        );

      renderizarLista();

    }, erro => {
      console.error("[Lalá] Falha ao ler catálogo:", erro);

      mostrarStatus(
        "Não foi possível ler o catálogo. Verifique as permissões do Firebase.",
        true
      );
    });

    listenerAtivo = true;
  }

  function renderizarEstoque(filtro) {
    const container = $("lala-kit-itens-estoque");

    if (!container) return;

    const state = window.State || {};

    const itens = Array.isArray(state.estoqueArray)
      ? state.estoqueArray
      : [];

    const busca = normalizar(
      filtro || ($("lala-kit-busca-estoque") || {}).value || ""
    );

    container.replaceChildren();

    const filtrados = itens.filter(item =>
      normalizar(item.nome).includes(busca) ||
      normalizar(item.categoria).includes(busca) ||
      normalizar(item.modelo).includes(busca)
    );

    if (!filtrados.length) {
      const vazio = document.createElement("p");

      vazio.className = "lala-kits-vazio";

      vazio.textContent = itens.length
        ? "Nenhum item encontrado com essa busca."
        : "O estoque ainda não carregou ou está vazio.";

      container.appendChild(vazio);
      return;
    }

    filtrados.forEach(item => {
      const label = document.createElement("label");

      label.className = "lala-kit-estoque-item";

      const check = document.createElement("input");

      check.type = "checkbox";
      check.value = item.nome;
      check.checked = estoqueSelecionado.has(item.nome);

      check.addEventListener("change", () => {
        if (check.checked) {
          estoqueSelecionado.add(item.nome);
        } else {
          estoqueSelecionado.delete(item.nome);
        }
      });

      if (item.imagem) {
        const img = document.createElement("img");

        img.src = item.imagem;
        img.alt = "";
        img.loading = "lazy";

        label.append(check, img);
      } else {
        label.append(check);
      }

      const texto = document.createElement("span");

      texto.textContent =
        item.nome +
        (item.categoria ? " · " + item.categoria : "");

      label.appendChild(texto);
      container.appendChild(label);
    });
  }

  function renderizarLista() {
    const container = $("lala-kits-lista");
    const contador = $("lala-kits-contador");

    if (!container) return;

    if (contador) {
      contador.textContent =
        kits.length + (kits.length === 1 ? " kit" : " kits");
    }

    const filtro = normalizar(
      ($("lala-kit-filtro") || {}).value || ""
    );

    const filtrados = kits.filter(k =>
      normalizar(k.nome).includes(filtro) ||
      normalizar(k.categoria).includes(filtro) ||
      normalizar(k.descricao).includes(filtro)
    );

    container.replaceChildren();

    if (!filtrados.length) {
      const vazio = document.createElement("p");

      vazio.className = "lala-kits-vazio";

      vazio.textContent = kits.length
        ? "Nenhum kit corresponde à busca."
        : "Nenhum kit cadastrado ainda. Use o formulário para adicionar o primeiro.";

      container.appendChild(vazio);
      return;
    }

    filtrados.forEach(kit => {
      const card = document.createElement("article");

      card.className = "lala-kit-card";

      if (kit.imagem) {
        const img = document.createElement("img");

        img.src = kit.imagem;
        img.alt = kit.nome || "Foto do kit";
        img.loading = "lazy";

        card.appendChild(img);
      } else {
        const semImagem = document.createElement("div");

        semImagem.className = "lala-kit-card-sem-imagem";
        semImagem.textContent = "🎁";

        card.appendChild(semImagem);
      }

      const conteudo = document.createElement("div");

      conteudo.className = "lala-kit-card-conteudo";

      const topo = document.createElement("div");

      topo.className = "lala-kit-card-titulo";

      const nome = document.createElement("strong");

      nome.textContent = kit.nome || "Kit sem nome";

      const preco = document.createElement("span");

      preco.className = "lala-kit-card-preco";
      preco.textContent = moeda(kit.preco);

      topo.append(nome, preco);

      const categoria = document.createElement("small");

      categoria.textContent = kit.categoria || "Sem categoria";

      const itens = document.createElement("small");

      const nomesItens = Array.isArray(kit.itensEstoque)
        ? kit.itensEstoque
        : [];

      itens.textContent = nomesItens.length
        ? nomesItens.join(", ")
        : (kit.descricao || "Sem descrição cadastrada");

      const status = document.createElement("span");

      status.className =
        "lala-kit-status-pill" +
        (kit.ativo === false ? " inativo" : "");

      status.textContent =
        kit.ativo === false
          ? "INATIVO PARA A LALÁ"
          : "ATIVO PARA A LALÁ";

      const acoes = document.createElement("div");

      acoes.className = "lala-kit-card-acoes";

      [
        ["editar", "✏️ Editar"],
        [
          kit.ativo === false ? "ativar" : "desativar",
          kit.ativo === false ? "✓ Ativar" : "⏸ Desativar"
        ],
        ["remover", "🗑️ Remover"]
      ].forEach(([acao, rotulo]) => {
        const botao = document.createElement("button");

        botao.type = "button";
        botao.dataset.acao = acao;
        botao.dataset.id = kit.id;
        botao.textContent = rotulo;

        acoes.appendChild(botao);
      });

      conteudo.append(topo, categoria, itens, status, acoes);

      card.appendChild(conteudo);
      container.appendChild(card);
    });
  }

  function limparFormulario() {
    const form = $("lala-kit-form");

    if (form) form.reset();

    $("lala-kit-id").value = "";

    $("lala-kit-form-titulo").textContent = "➕ Adicionar kit";
    $("lala-kit-salvar").textContent = "💾 Salvar kit";
    $("lala-kit-cancelar").hidden = true;
    $("lala-kit-ativo").checked = true;

    $("lala-kit-imagem-preview").hidden = true;
    $("lala-kit-imagem-preview").replaceChildren();

    imagemBase64 = "";
    estoqueSelecionado = new Set();

    renderizarEstoque();
    mostrarStatus("");
  }

  function editarKit(id) {
    const kit = kits.find(item => item.id === id);

    if (!kit) return;

    $("lala-kit-id").value = kit.id;
    $("lala-kit-nome").value = kit.nome || "";
    $("lala-kit-categoria").value =
      kit.categoria || "Pegue e Monte";

    $("lala-kit-preco").value =
      Number(kit.preco || 0).toFixed(2);

    $("lala-kit-descricao").value = kit.descricao || "";

    $("lala-kit-temas").value =
      Array.isArray(kit.temas)
        ? kit.temas.join(", ")
        : (kit.temas || "");

    $("lala-kit-ativo").checked = kit.ativo !== false;

    imagemBase64 = kit.imagem || "";

    estoqueSelecionado = new Set(
      Array.isArray(kit.itensEstoque)
        ? kit.itensEstoque
        : []
    );

    $("lala-kit-form-titulo").textContent = "✏️ Editar kit";
    $("lala-kit-salvar").textContent = "💾 Atualizar kit";
    $("lala-kit-cancelar").hidden = false;

    const preview = $("lala-kit-imagem-preview");

    preview.replaceChildren();

    if (imagemBase64) {
      const img = document.createElement("img");

      img.src = imagemBase64;
      img.alt = "Prévia da foto do kit";

      preview.appendChild(img);
      preview.hidden = false;
    }

    renderizarEstoque();

    $("lala-kit-form").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  async function processarImagem(file) {
    if (!file) return imagemBase64;

    if (!file.type || !file.type.startsWith("image/")) {
      throw new Error("Selecione um arquivo de imagem válido.");
    }

    if (file.size > 8 * 1024 * 1024) {
      throw new Error("A imagem deve ter até 8 MB antes da redução.");
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onerror = () =>
        reject(new Error("Não foi possível ler a imagem."));

      reader.onload = event => {
        const img = new Image();

        img.onerror = () =>
          reject(new Error("Arquivo de imagem inválido."));

        img.onload = () => {
          const max = 700;

          const ratio = Math.min(1, max / img.width);

          const canvas = document.createElement("canvas");

          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);

          const ctx = canvas.getContext("2d");

          ctx.drawImage(
            img,
            0,
            0,
            canvas.width,
            canvas.height
          );

          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };

        img.src = event.target.result;
      };

      reader.readAsDataURL(file);
    });
  }

  async function salvarKit(event) {
    event.preventDefault();

    const db = dbAtual();
    const state = window.State || {};

    if (!db || !state.usuarioUID) {
      mostrarStatus(
        "Entre no sistema antes de salvar o catálogo.",
        true
      );
      return;
    }

    const nome = $("lala-kit-nome").value.trim();
    const categoria = $("lala-kit-categoria").value;
    const preco = Number($("lala-kit-preco").value);

    if (!nome) {
      return mostrarStatus("Informe o nome do kit.", true);
    }

    if (!Number.isFinite(preco) || preco < 0) {
      return mostrarStatus("Informe um preço válido.", true);
    }

    const botao = $("lala-kit-salvar");

    botao.disabled = true;

    mostrarStatus("Salvando kit...");

    try {
      const arquivo = $("lala-kit-imagem").files[0];

      if (arquivo) {
        imagemBase64 = await processarImagem(arquivo);
      }

      const temas = $("lala-kit-temas").value
        .split(",")
        .map(v => v.trim())
        .filter(Boolean);

      const dados = {
        nome,
        categoria,
        preco: Number(preco.toFixed(2)),
        descricao: $("lala-kit-descricao").value.trim(),
        temas,
        itensEstoque: Array.from(estoqueSelecionado),
        imagem: imagemBase64 || "",
        ativo: $("lala-kit-ativo").checked,
        origem: "catalogo_comercial_lala",
        atualizadoEm: Date.now(),
        atualizadoPor: state.usuarioUID
      };

      const id = $("lala-kit-id").value;

      if (id) {
        await db.ref(PATH + "/" + id).update(dados);
      } else {
        dados.criadoEm = Date.now();
        dados.criadoPor = state.usuarioUID;

        const novo = db.ref(PATH).push();

        await novo.set(dados);
      }

      limparFormulario();

      mostrarStatus("Kit salvo com sucesso!");

    } catch (erro) {
      console.error("[Lalá] Erro ao salvar kit:", erro);

      mostrarStatus(
        erro && erro.code === "PERMISSION_DENIED"
          ? "O Firebase bloqueou a gravação. Precisamos verificar as permissões."
          : (erro.message || "Não foi possível salvar o kit."),
        true
      );

    } finally {
      botao.disabled = false;
    }
  }

  async function alterarStatus(id, ativo) {
    const db = dbAtual();

    if (!db) {
      return mostrarStatus("Firebase indisponível.", true);
    }

    try {
      await db.ref(PATH + "/" + id).update({
        ativo: !!ativo,
        atualizadoEm: Date.now(),
        atualizadoPor: (window.State || {}).usuarioUID || ""
      });

    } catch (erro) {
      console.error(erro);

      mostrarStatus(
        "Não foi possível alterar o status. Verifique as permissões do Firebase.",
        true
      );
    }
  }

  async function removerKit(id) {
    const kit = kits.find(item => item.id === id);

    if (!kit) return;

    if (!window.confirm(
      'Remover o kit "' + (kit.nome || "sem nome") +
      '" do catálogo da Lalá?'
    )) {
      return;
    }

    const db = dbAtual();

    if (!db) {
      return mostrarStatus("Firebase indisponível.", true);
    }

    try {
      await db.ref(PATH + "/" + id).remove();

      mostrarStatus("Kit removido do catálogo da Lalá.");

      if ($("lala-kit-id").value === id) {
        limparFormulario();
      }

    } catch (erro) {
      console.error(erro);

      mostrarStatus(
        "Não foi possível remover o kit. Verifique as permissões do Firebase.",
        true
      );
    }
  }

  function bind() {
    document.addEventListener("click", event => {

      const abrir = event.target.closest(
        "[data-lala-open-catalogo-kits]"
      );

      if (abrir) {
        event.preventDefault();
        abrirPainel();
        return;
      }

      if (event.target.closest("#lala-kits-voltar")) {
        voltarTreinamentos();
        return;
      }

      const acao = event.target.closest(
        "#lala-kits-lista button[data-acao]"
      );

      if (acao) {
        const id = acao.dataset.id;

        if (acao.dataset.acao === "editar") editarKit(id);
        if (acao.dataset.acao === "ativar") alterarStatus(id, true);
        if (acao.dataset.acao === "desativar") alterarStatus(id, false);
        if (acao.dataset.acao === "remover") removerKit(id);
      }

      if (event.target.closest("#lala-kit-cancelar")) {
        limparFormulario();
      }
    });

    $("lala-kit-form")?.addEventListener(
      "submit",
      salvarKit
    );

    $("lala-kit-busca-estoque")?.addEventListener(
      "input",
      event => renderizarEstoque(event.target.value)
    );

    $("lala-kit-filtro")?.addEventListener(
      "input",
      renderizarLista
    );

    $("lala-kit-imagem")?.addEventListener(
      "change",
      async event => {
        const file = event.target.files &&
          event.target.files[0];

        const preview = $("lala-kit-imagem-preview");

        if (!file) return;

        try {
          const imagem = await processarImagem(file);

          imagemBase64 = imagem;

          const img = document.createElement("img");

          img.src = imagem;
          img.alt = "Prévia da foto selecionada";

          preview.replaceChildren(img);
          preview.hidden = false;

        } catch (erro) {
          mostrarStatus(erro.message, true);
          event.target.value = "";
        }
      }
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  window.LalaCatalogoKits = {
    abrir: abrirPainel,
    listar: () => kits.slice(),
    atualizarEstoque: renderizarEstoque
  };

})();
