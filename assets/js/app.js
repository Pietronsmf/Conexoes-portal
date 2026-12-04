/* =====================================================================
   Petrobras Conexões para Inovação · protótipo
   JavaScript sem dependências. Cada página declara data-page no <body>.
   ===================================================================== */
(function () {
  "use strict";

  var CI = (window.CI = window.CI || {});
  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Utilidades ---------- */
  var $ = function (sel, ctx) {
    return (ctx || doc).querySelector(sel);
  };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel));
  };

  var store = {
    get: function (k) {
      try {
        return window.localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set: function (k, v) {
      try {
        window.localStorage.setItem(k, v);
      } catch (e) {
        /* armazenamento indisponível: segue sem lembrar */
      }
    },
    remove: function (k) {
      try {
        window.localStorage.removeItem(k);
      } catch (e) {
        /* idem */
      }
    },
  };

  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return ESC[ch];
    });
  }

  function norm(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
  }

  /* ---------- Datas (prazos relativos a hoje) ---------- */
  var DAY = 86400000;
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var fmtLongIntl = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });

  function addDays(n) {
    return new Date(today.getTime() + n * DAY);
  }
  function fmtShort(d) {
    return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear();
  }
  function fmtLong(d) {
    return fmtLongIntl.format(d);
  }
  function isoDate(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + dd;
  }

  function status(c) {
    var d = c.prazoDias;
    if (d < 0) return { key: "encerrado", label: "Encerrado", left: "" };
    var left = d === 0 ? "Último dia" : d === 1 ? "Falta 1 dia" : "Faltam " + d + " dias";
    if (d <= 10) return { key: "prazo", label: "Últimos dias", left: left };
    return { key: "aberto", label: "Inscrições abertas", left: left };
  }
  CI.status = status;

  /* Fração do período de inscrição que já passou (barra de prazo) */
  function progress(c) {
    if (c.prazoDias < 0) return 1;
    var pub = c.publicadoDias || 0;
    var total = pub + c.prazoDias;
    var p = total > 0 ? pub / total : 1;
    return Math.max(0.04, Math.min(1, p)).toFixed(3);
  }

  /* Contagem regressiva: número grande + unidade */
  function countdown(c) {
    var d = c.prazoDias;
    if (d < 0) return null;
    if (d === 0) return { num: "Hoje", unit: "último<br>dia", long: "último dia para<br>enviar a proposta", short: "último dia" };
    if (d === 1) return { num: "1", unit: "dia<br>restante", long: "dia para enviar<br>a proposta", short: "dia" };
    return { num: String(d), unit: "dias<br>restantes", long: "dias para enviar<br>a proposta", short: "dias" };
  }

  function meterHTML(extra) {
    return '<span class="meter' + (extra || "") + '" aria-hidden="true"><span class="meter__bar"></span></span>';
  }

  function proposalHref(c) {
    return "entrar.html?next=" + encodeURIComponent("desafio.html?id=" + c.id) + "&acao=proposta";
  }

  /* ---------- Componentes renderizados ---------- */
  function cardHTML(c, i) {
    var m = CI.modulos[c.modulo];
    var s = status(c);
    var prazo = addDays(c.prazoDias);
    var cd = countdown(c);
    var when =
      s.key === "encerrado"
        ? '<div class="card__when"><span class="deadline__label">Encerrado em <time datetime="' + isoDate(prazo) + '">' + fmtShort(prazo) + "</time></span>" + meterHTML() + "</div>"
        : '<p class="countdown"><span class="countdown__num">' + cd.num + '</span><span class="countdown__unit">' + cd.unit + "</span></p>" +
          '<div class="card__when"><span class="deadline__label">Propostas até <time datetime="' + isoDate(prazo) + '">' + fmtShort(prazo) + "</time></span>" + meterHTML() + "</div>";
    return (
      '<article class="card card--' + s.key + ' is-new" style="--i:' + (i || 0) + ";--p:" + progress(c) + '">' +
      '<div class="shell"><div class="core">' +
      '<div class="chead">' +
      coverHTML("assets/media/desafios/" + c.id + ".webp", (c.foco == null ? 50 : c.foco) + "% 50%", 1200, 800) +
      '<div class="card__top">' +
      '<span class="card__module"><span class="card__icon"><i class="ph-light ph-' + m.icone + '" aria-hidden="true"></i></span>' + esc(m.nome) + "</span>" +
      '<span class="status status--' + s.key + '">' + s.label + "</span>" +
      "</div>" +
      '<h3 class="card__title"><a href="desafio.html?id=' + encodeURIComponent(c.id) + '">' + esc(c.titulo) + "</a></h3>" +
      "</div>" +
      '<p class="card__summary">' + esc(c.resumo) + "</p>" +
      '<div class="card__tags"><span class="tag">' + esc(c.area) + '</span><span class="tag">' + esc(c.tema) + "</span></div>" +
      '<div class="card__foot">' + when +
      '<span class="card__go" aria-hidden="true"><i class="ph-light ph-arrow-right"></i></span></div>' +
      "</div></div></article>"
    );
  }

  /* Home: card de foto com degradê verde, como os cards de tecnologia do site Petrobras */
  function photoCardHTML(c, i) {
    var m = CI.modulos[c.modulo];
    var s = status(c);
    var prazo = addDays(c.prazoDias);
    return (
      '<li class="pcard pcard--' + s.key + '" style="--col:' + ((i || 0) % 3) + '" data-item>' +
      '<a class="pcard__link" href="desafio.html?id=' + encodeURIComponent(c.id) + '" aria-label="' +
      esc(c.titulo + ". " + m.nome + ", " + s.label.toLowerCase() + ". Propostas até " + fmtShort(prazo) + ", " + s.left.toLowerCase() + ".") + '">' +
      '<img class="pcard__img" src="assets/media/desafios/' + c.id + '.webp" alt="" width="1200" height="800" loading="lazy" style="object-position:' + (c.foco == null ? 50 : c.foco) + '% 50%">' +
      (s.key === "prazo" ? '<span class="pcard__flag"><span class="status status--prazo status--sm">Últimos dias</span></span>' : "") +
      '<span class="pcard__body">' +
      '<span class="pcard__module">' + esc(m.nome) + "</span>" +
      '<span class="pcard__title">' + esc(c.titulo) + "</span>" +
      '<span class="pcard__meta">' + s.left + " · até " + fmtShort(prazo) + "</span>" +
      '<span class="pcard__btn">Ver desafio <i class="ph-light ph-arrow-right"></i></span>' +
      "</span></a></li>"
    );
  }

  /* Cards de foto sobem e aparecem quando entram na tela, em sequência por coluna */
  function revealCards(scope) {
    var cards = $$(".pcard", scope);
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      cards.forEach(function (c) {
        c.classList.add("is-in");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    cards.forEach(function (c) {
      io.observe(c);
    });
  }

  /* Página do desafio: "Outros desafios abertos" no formato da vitrine da home */
  function relatedShowcaseHTML(list) {
    return (
      '<section class="showcase showcase--related" aria-labelledby="rel-title">' +
      '<div class="showcase__bg" aria-hidden="true"><div class="showcase__sticky">' +
      '<img class="showcase__photo" src="assets/media/vitrine-1920.webp" srcset="assets/media/vitrine-1080.webp 1080w, assets/media/vitrine-1920.webp 1920w" sizes="100vw" alt="" width="1920" height="1280" loading="lazy" decoding="async">' +
      "</div></div>" +
      '<div class="showcase__inner"><div class="container">' +
      '<header class="showcase__head"><h2 class="title-xl" id="rel-title">Outros desafios abertos</h2>' +
      '<div class="showcase__intro"><p>Chamadas do mesmo módulo aparecem primeiro; depois, os prazos mais próximos. Leia o desafio, confira o prazo e envie a sua proposta pelo portal.</p></div></header>' +
      '<ul class="sgrid">' + list.map(photoCardHTML).join("") + "</ul>" +
      '<div class="showcase__foot"><a class="btn-outline" href="desafios.html">Ver todos os desafios <i class="ph-light ph-arrow-right" aria-hidden="true"></i></a></div>' +
      "</div></div></section>"
    );
  }

  /* ---------- Projetos de chamadas anteriores: o retorno de quem participou ---------- */
  function caseById(id) {
    return (CI.projetos || []).find(function (p) {
      return p.id === id;
    });
  }

  /* Na lista: os projetos do módulo filtrado vêm primeiro; depois, os mais recentes */
  function sortedCases(modulo) {
    return (CI.projetos || []).slice().sort(function (a, b) {
      var ma = a.modulo === modulo ? 0 : 1;
      var mb = b.modulo === modulo ? 0 : 1;
      return ma - mb || b.ano - a.ano;
    });
  }

  /* No desafio: mesmo módulo pesa mais, depois mesmo tema e mesma área */
  function caseScore(c, p) {
    return (p.modulo === c.modulo ? 4 : 0) + (p.tema === c.tema ? 2 : 0) + (p.area === c.area ? 1 : 0);
  }
  function relatedCases(c, n) {
    return (CI.projetos || [])
      .map(function (p) {
        return { p: p, s: caseScore(c, p) };
      })
      .sort(function (a, b) {
        return b.s - a.s || b.p.ano - a.p.ano;
      })
      .slice(0, n || 2)
      .map(function (x) {
        return x.p;
      });
  }
  /* Por que o caso aparece neste desafio: "Mesmo módulo e mesmo tema" */
  function caseWhy(c, p) {
    var r = [];
    if (p.modulo === c.modulo) r.push("mesmo módulo");
    if (p.tema === c.tema) r.push("mesmo tema");
    if (p.area === c.area) r.push("mesma área");
    if (!r.length) return "Outro módulo, para comparar";
    return cap(r.length > 1 ? r.slice(0, -1).join(", ") + " e " + r[r.length - 1] : r[0]);
  }

  /* O outro lado do impacto, conforme quem executou o projeto */
  function caseSide(p) {
    return (
      {
        startups: { rotulo: "Para a startup", icone: "rocket-launch" },
        parcerias: { rotulo: "Para o grupo de pesquisa", icone: "graduation-cap" },
      }[p.modulo] || { rotulo: "Para a empresa", icone: "storefront" }
    );
  }

  /* Iniciais da empresa ou do grupo, para o monograma do cartão */
  function initials(name) {
    var w = name.split(/\s+/).filter(function (x) {
      return x.length > 2 && x.charAt(0) === x.charAt(0).toUpperCase();
    });
    return ((w[0] || name).charAt(0) + (w[1] ? w[1].charAt(0) : "")).toUpperCase();
  }

  /* Número que sobe ao aparecer; o valor final fica para leitores de tela */
  function numHTML(t) {
    return '<span class="visually-hidden">' + esc(t) + '</span><span aria-hidden="true" data-countup>' + esc(t) + "</span>";
  }
  function animateCount(el) {
    var final = el.getAttribute("data-final") || el.textContent;
    el.setAttribute("data-final", final);
    var re = /\d+(?:,\d+)?/g;
    var nums = final.match(re);
    if (!nums || reduceMotion.matches) return;
    var arrow = final.indexOf("→") !== -1 && nums.length === 2;
    var to = nums.map(function (n) {
      return parseFloat(n.replace(",", "."));
    });
    var dec = nums.map(function (n) {
      return (n.split(",")[1] || "").length;
    });
    /* "11 → 34": o primeiro fica, o segundo sobe a partir dele; os demais sobem do zero */
    var from = to.map(function (v, i) {
      return arrow ? (i === 0 ? v : to[0]) : 0;
    });
    var t0 = null;
    cancelAnimationFrame(el._raf || 0);
    function frame(now) {
      if (t0 === null) t0 = now;
      var k = Math.min(1, (now - t0) / 900);
      var e = 1 - Math.pow(1 - k, 3);
      var i = 0;
      el.textContent = final.replace(re, function () {
        var v = from[i] + (to[i] - from[i]) * e;
        var s = v.toFixed(dec[i]).replace(".", ",");
        i++;
        return s;
      });
      if (k < 1) el._raf = requestAnimationFrame(frame);
      else el.textContent = final;
    }
    el._raf = requestAnimationFrame(frame);
  }
  var countIO = null;
  function initCountUps(root) {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) return;
    if (!countIO) {
      countIO = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            countIO.unobserve(e.target);
            var card = e.target.closest(".case");
            if (card) card.classList.remove("is-pending");
            $$("[data-countup]", e.target).forEach(function (n, k) {
              if (n.offsetParent === null) return;
              setTimeout(function () {
                animateCount(n);
              }, k * 140);
            });
          });
        },
        { threshold: 0.5 }
      );
    }
    $$(".impact", root).forEach(function (el) {
      /* a linha do tempo do cartão se preenche junto com os números */
      var card = el.closest(".case");
      if (card) card.classList.add("is-pending");
      countIO.observe(el);
    });
  }

  /* Linha do tempo do caso em escala: um ponto por marco, posição pelo mês */
  function journeyHTML(p) {
    var marks = p.caminho.map(function (st) {
      var mm = /(\d+)/.exec(st[1]);
      return { m: mm ? +mm[1] : 0, t: cap(st[1]) + ": " + st[0] };
    });
    var last = marks[marks.length - 1].m || 1;
    return (
      '<div class="journey">' +
      '<span class="journey__track" aria-hidden="true"><span class="journey__fill"></span>' +
      marks
        .map(function (mk, k) {
          return '<span class="journey__dot' + (k === marks.length - 1 ? " is-last" : "") + '" style="--x:' + ((mk.m / last) * 100).toFixed(1) + '%" title="' + esc(mk.t) + '"></span>';
        })
        .join("") +
      "</span>" +
      '<span class="journey__label"><strong>' + last + " meses</strong> " + esc(CI.etapasAte[p.etapa] || "") + "</span>" +
      "</div>"
    );
  }

  /* Impacto no cartão: o número principal de cada lado. Com a visão de um lado só (página do desafio),
     aparecem também o segundo número e o que mudou (itens .impact__extra) */
  function impactHTML(p) {
    var side = caseSide(p);
    function col(cls, icon, who, nums, note) {
      return (
        '<div class="impact__side impact__side--' + cls + '">' +
        '<p class="impact__who"><i class="ph-light ph-' + icon + '" aria-hidden="true"></i>' + who + "</p>" +
        '<div class="impact__nums">' +
        nums
          .slice(0, 2)
          .map(function (mt, k) {
            return (
              '<div class="impact__item' + (k ? " impact__extra" : "") + '"><p class="impact__num">' + numHTML(mt[0]) + "</p>" +
              '<p class="impact__label">' + esc(mt[1]) + "</p></div>"
            );
          })
          .join("") +
        "</div>" +
        (note ? '<p class="impact__note impact__extra"><i class="ph-light ph-check-circle" aria-hidden="true"></i>' + esc(note) + "</p>" : "") +
        "</div>"
      );
    }
    return (
      '<div class="impact" role="group" aria-label="Impacto do projeto">' +
      col("petro", "factory", "Para a Petrobras", p.impacto.petrobras, p.retornoPetrobras[0]) +
      col("empresa", side.icone, side.rotulo, p.impacto.empresa, p.retornoEmpresa[0]) +
      "</div>"
    );
  }

  /* Foto ilustrativa do cartão: decorativa (o título já diz do que se trata) */
  function coverHTML(src, pos, w, h) {
    return (
      '<div class="cover" aria-hidden="true"><img src="' + src + '" alt="" width="' + w + '" height="' + h + '" loading="lazy" decoding="async"' +
      ' style="object-position:' + pos + '"></div>'
    );
  }

  /* ---------- Protótipo: estilo das imagens dos cartões, para escolher entre alternativas ----------
     foto: foto no topo · duotone: foto nas cores do site · titulo: capa com o título sobre a foto ·
     mini: miniatura ao lado do título. Escolha por ?capa=..., lembrada no navegador. */
  var CAPAS = [
    ["foto", "Foto"],
    ["duotone", "Duotone"],
    ["titulo", "Capa"],
    ["mini", "Miniatura"],
  ];
  function initCapa() {
    var ok = CAPAS.map(function (c) {
      return c[0];
    });
    var q = new URLSearchParams(location.search).get("capa");
    var v = ok.indexOf(q) !== -1 ? q : store.get("ci-capa");
    if (ok.indexOf(v) === -1) v = "foto";
    root.dataset.capa = v;
    var page = doc.body.getAttribute("data-page");
    if (page !== "desafio" && page !== "desafios") return;
    var box = doc.createElement("div");
    box.className = "capa-pick";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Protótipo: estilo das imagens dos cartões");
    box.innerHTML =
      '<span class="capa-pick__label">Imagens</span>' +
      CAPAS.map(function (c, k) {
        return (
          '<button type="button" data-capa-opt="' + c[0] + '" aria-pressed="' + (c[0] === v) + '">' +
          '<span class="capa-pick__key" aria-hidden="true">' + "ABCD".charAt(k) + "</span>" + '<span class="capa-pick__name">' + c[1] + "</span></button>"
        );
      }).join("");
    doc.body.appendChild(box);
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-capa-opt]");
      if (!b) return;
      var nv = b.getAttribute("data-capa-opt");
      var apply = function () {
        root.dataset.capa = nv;
      };
      if (doc.startViewTransition && !reduceMotion.matches) doc.startViewTransition(apply);
      else apply();
      store.set("ci-capa", nv);
      $$("[data-capa-opt]", box).forEach(function (x) {
        x.setAttribute("aria-pressed", String(x === b));
      });
      var u = new URL(location.href);
      u.searchParams.set("capa", nv);
      history.replaceState(null, "", u);
    });
  }

  /* opts.why: por que o caso aparece (carrossel da página do desafio) */
  function caseCardHTML(p, i, opts) {
    var m = CI.modulos[p.modulo];
    opts = opts || {};
    return (
      '<article class="case case--' + p.etapa + '" style="--i:' + (i || 0) + '">' +
      '<div class="shell"><div class="core">' +
      '<div class="chead">' +
      coverHTML("assets/media/projetos/" + p.id + ".webp", "50% 50%", 960, 600) +
      '<div class="card__top">' +
      '<span class="card__module"><span class="card__icon"><i class="ph-light ph-' + m.icone + '" aria-hidden="true"></i></span>' + esc(m.nome) + "</span>" +
      '<span class="case__stage case__stage--' + p.etapa + '">' + esc(CI.etapas[p.etapa]) + "</span>" +
      "</div>" +
      '<h3 class="case__title"><button type="button" data-case="' + esc(p.id) + '" aria-haspopup="dialog">' + esc(p.titulo) + "</button></h3>" +
      "</div>" +
      '<p class="case__who"><span class="case__avatar" aria-hidden="true">' + esc(initials(p.empresa)) + "</span>" +
      "<span><strong>" + esc(p.empresa) + "</strong><span>" + esc(p.perfil) + (opts.why ? " · " + p.ano : "") + "</span></span></p>" +
      journeyHTML(p) +
      impactHTML(p) +
      '<div class="case__foot">' +
      (opts.why
        ? '<span class="case__why"><i class="ph-light ph-intersect" aria-hidden="true"></i>' + esc(opts.why) + "</span>"
        : '<span class="case__year">Chamada de ' + p.ano + "</span>") +
      '<span class="case__more" aria-hidden="true">Ver o impacto <i class="ph-light ph-arrow-right"></i></span></div>' +
      "</div></div></article>"
    );
  }

  function caseDialogHTML(p, nav) {
    var m = CI.modulos[p.modulo];
    function list(arr) {
      return (
        '<ul class="case-x__list">' +
        arr
          .map(function (t) {
            return '<li><i class="ph-light ph-check-circle" aria-hidden="true"></i><span>' + esc(t) + "</span></li>";
          })
          .join("") +
        "</ul>"
      );
    }
    var side = caseSide(p);
    /* Um lado do impacto: os números e o que mudou, em lista */
    function sideHTML(cls, icon, who, sub, nums, items) {
      return (
        '<section class="case-x__side case-x__side--' + cls + '" aria-label="' + esc(who) + '">' +
        '<div class="case-x__side-head"><span class="case-x__side-icon" aria-hidden="true"><i class="ph-light ph-' + icon + '"></i></span>' +
        "<div><h4>" + who + "</h4><p>" + esc(sub) + "</p></div></div>" +
        '<dl class="case-x__nums">' +
        nums
          .map(function (mt) {
            return "<div><dt>" + esc(mt[1]) + "</dt><dd>" + esc(mt[0]) + "</dd></div>";
          })
          .join("") +
        "</dl>" +
        list(items) +
        "</section>"
      );
    }
    return (
      '<div class="case-x__bar"><button class="case-x__close" type="button" data-case-close aria-label="Fechar"><i class="ph-light ph-x" aria-hidden="true"></i></button></div>' +
      '<div class="case-x__cover cover" aria-hidden="true"><img src="assets/media/projetos/' + p.id + '.webp" alt="" width="960" height="600" decoding="async"></div>' +
      '<header class="case-x__head">' +
      '<div class="case-x__meta"><span class="card__module"><span class="card__icon"><i class="ph-light ph-' + m.icone + '" aria-hidden="true"></i></span>' + esc(m.nome) + "</span>" +
      '<span class="case__stage case__stage--' + p.etapa + '">' + esc(CI.etapas[p.etapa]) + "</span></div>" +
      '<h2 class="case-x__title" id="case-x-title">' + esc(p.titulo) + "</h2>" +
      '<p class="case-x__who"><strong>' + esc(p.empresa) + "</strong> · " + esc(p.perfil) + " · chamada de " + p.ano + "</p>" +
      '<p class="case-x__summary">' + esc(p.resumo) + "</p>" +
      "</header>" +
      '<section class="case-x__impact" aria-labelledby="case-x-impact">' +
      '<h3 class="case-x__impact-title" id="case-x-impact">Impacto do projeto</h3>' +
      '<div class="case-x__sides">' +
      sideHTML("petro", "factory", "Para a Petrobras", "Quem lançou o desafio", p.impacto.petrobras, p.retornoPetrobras) +
      sideHTML("empresa", side.icone, side.rotulo, p.empresa, p.impacto.empresa, p.retornoEmpresa) +
      "</div></section>" +
      '<div class="case-x__grid">' +
      '<section class="case-x__block"><h3>O problema</h3><p>' + esc(p.desafio) + "</p></section>" +
      '<section class="case-x__block"><h3>A solução</h3><p>' + esc(p.solucao) + "</p></section>" +
      "</div>" +
      '<section class="case-x__block"><h3>Do aceite ao resultado</h3><ol class="case-x__path">' +
      p.caminho
        .map(function (st) {
          return '<li><span class="case-x__when">' + esc(st[1]) + "</span><span>" + esc(st[0]) + "</span></li>";
        })
        .join("") +
      "</ol></section>" +
      '<figure class="case-x__quote"><span class="case-x__quote-icon" aria-hidden="true"><i class="ph-light ph-quotes"></i></span>' +
      "<blockquote><p>" + esc(p.depoimento[0]) + "</p></blockquote><figcaption>" + esc(p.depoimento[1]) + ", " + esc(p.empresa) + "</figcaption></figure>" +
      '<dl class="case-x__facts">' +
      "<div><dt>Recursos</dt><dd>" + esc(p.aporte) + "</dd></div>" +
      "<div><dt>Duração</dt><dd>" + esc(p.duracao) + "</dd></div>" +
      "<div><dt>Área</dt><dd>" + esc(p.area) + "</dd></div>" +
      "</dl>" +
      '<footer class="case-x__foot">' +
      (nav
        ? '<div class="case-x__nav" role="group" aria-label="Outros casos">' +
          '<button class="case-x__step" type="button" data-case-step="-1" aria-label="Caso anterior"><i class="ph-light ph-caret-left" aria-hidden="true"></i></button>' +
          '<span class="case-x__pos">' + (nav.i + 1) + " de " + nav.n + "</span>" +
          '<button class="case-x__step" type="button" data-case-step="1" aria-label="Próximo caso"><i class="ph-light ph-caret-right" aria-hidden="true"></i></button></div>'
        : "") +
      '<p class="proto-note"><i class="ph-light ph-info" aria-hidden="true"></i>Caso ilustrativo: empresa e números fictícios.</p>' +
      '<a class="btn btn--primary btn--sm" href="desafios.html?modulo=' + p.modulo + '">Ver desafios de ' + esc(m.nome) + "</a></footer>"
    );
  }

  /* Painel com o caso completo (dialog nativo: foco preso, Esc fecha, fundo inerte).
     Aberto a partir de uma lista de cartões, navega pelos casos da mesma lista (botões ou setas). */
  var caseDlg = null;
  function closeCase() {
    if (!caseDlg || !caseDlg.open) return;
    caseDlg.classList.remove("is-in");
    var opener = caseDlg._opener;
    setTimeout(
      function () {
        if (caseDlg.open) caseDlg.close();
        /* o assistente aberto em tela cheia (celular) mantém a rolagem travada */
        if (!doc.querySelector('.assist__panel[aria-modal="true"]')) root.classList.remove("is-locked");
        if (opener && doc.contains(opener)) opener.focus();
      },
      reduceMotion.matches ? 0 : 200
    );
  }
  function renderCase(p) {
    var L = caseDlg._list;
    var nav = L && L.length > 1 ? { i: L.indexOf(p.id), n: L.length } : null;
    caseDlg._id = p.id;
    caseDlg.innerHTML =
      '<div class="case-x__panel">' + caseDialogHTML(p, nav) + "</div>" +
      '<p class="visually-hidden" aria-live="polite" data-case-live></p>';
    CI.casesOpened = (CI.casesOpened || 0) + 1;
  }
  function stepCase(d) {
    var L = caseDlg && caseDlg._list;
    if (!L || L.length < 2) return;
    var j = (L.indexOf(caseDlg._id) + d + L.length) % L.length;
    var p = caseById(L[j]);
    if (!p) return;
    renderCase(p);
    var btn = caseDlg.querySelector('[data-case-step="' + d + '"]');
    if (btn) btn.focus();
    var live = caseDlg.querySelector("[data-case-live]");
    if (live) live.textContent = "Caso " + (j + 1) + " de " + L.length + ": " + p.titulo;
    /* ao fechar, o foco volta ao cartão do último caso visto */
    if (caseDlg._scope) {
      var card = caseDlg._scope.querySelector('[data-case="' + p.id + '"]');
      if (card) caseDlg._opener = card;
    }
  }
  function openCase(id, opener, list, scope) {
    var p = caseById(id);
    if (!p) return;
    if (!caseDlg) {
      caseDlg = doc.createElement("dialog");
      caseDlg.className = "case-x";
      caseDlg.setAttribute("aria-labelledby", "case-x-title");
      doc.body.appendChild(caseDlg);
      caseDlg.addEventListener("click", function (e) {
        var st = e.target.closest("[data-case-step]");
        if (st) {
          stepCase(+st.getAttribute("data-case-step"));
          return;
        }
        if (e.target === caseDlg || e.target.closest("[data-case-close]")) closeCase();
      });
      caseDlg.addEventListener("cancel", function (e) {
        e.preventDefault();
        closeCase();
      });
      caseDlg.addEventListener("keydown", function (e) {
        if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.altKey && !e.metaKey && !e.ctrlKey) {
          if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
          e.preventDefault();
          stepCase(e.key === "ArrowLeft" ? -1 : 1);
        }
      });
    }
    caseDlg._list = list && list.indexOf(id) !== -1 ? list : null;
    caseDlg._scope = scope || null;
    renderCase(p);
    caseDlg._opener = opener || doc.activeElement;
    if (typeof caseDlg.showModal === "function") {
      if (!caseDlg.open) caseDlg.showModal();
    } else caseDlg.setAttribute("open", "");
    root.classList.add("is-locked");
    requestAnimationFrame(function () {
      caseDlg.classList.add("is-in");
    });
  }
  CI.openCase = openCase;

  function initCases() {
    doc.addEventListener("click", function (e) {
      var b = e.target.closest("[data-case]");
      if (!b) return;
      e.preventDefault();
      /* a lista de onde o caso foi aberto define a navegação dentro do painel */
      var scope = b.closest("[data-case-scope], .cases, .assist__cases");
      var list = scope
        ? $$("[data-case]", scope)
            .map(function (x) {
              return x.getAttribute("data-case");
            })
            .filter(function (v, k, a) {
              return a.indexOf(v) === k;
            })
        : null;
      openCase(b.getAttribute("data-case"), b, list, scope);
    });
  }

  /* ---------- Resultados anteriores no desafio: carrossel de casos ----------
     Todos os casos, do mais parecido com o desafio ao menos parecido, com o motivo de cada um.
     O seletor "Ver o impacto para" mostra os dois lados ou só um, com mais números. */
  function pastHTML(c) {
    var list = relatedCases(c, (CI.projetos || []).length);
    var done = list.filter(function (p) {
      return p.etapa !== "qualificacao";
    }).length;
    return (
      '<p class="prose-note">Projetos de chamadas anteriores, dos mais parecidos com este desafio aos menos parecidos, e o que cada um trouxe para a Petrobras e para quem participou.</p>' +
      '<div class="past" data-past data-view="ambos">' +
      '<div class="past__bar">' +
      '<p class="past__stats"><span class="past__stats-num">' + done + " de " + list.length + "</span> já viraram contrato, operação ou licença. Casos ilustrativos.</p>" +
      '<div class="seg seg--sm" data-seg-impacto role="group" aria-label="Ver o impacto para">' +
      '<div class="seg__inner"><div class="seg__track">' +
      '<button class="seg__btn" type="button" data-value="ambos" aria-pressed="true">Os dois lados</button>' +
      '<button class="seg__btn" type="button" data-value="petro" aria-pressed="false">Petrobras</button>' +
      '<button class="seg__btn" type="button" data-value="empresa" aria-pressed="false">Quem participou</button>' +
      '</div><div class="seg__active" aria-hidden="true"></div></div></div>' +
      "</div>" +
      '<ul class="past__track" id="past-track" data-case-scope aria-label="Projetos anteriores">' +
      list
        .map(function (p, i) {
          return '<li class="past__item">' + caseCardHTML(p, i, { why: caseWhy(c, p) }) + "</li>";
        })
        .join("") +
      "</ul>" +
      '<div class="past__nav">' +
      '<button class="past__btn" type="button" data-past-step="-1" aria-controls="past-track" aria-label="Projetos anteriores na lista" disabled><i class="ph-light ph-arrow-left" aria-hidden="true"></i></button>' +
      '<span class="past__dots" aria-hidden="true">' +
      list
        .map(function (p, k) {
          return '<span class="past__dot' + (k < 2 ? " is-on" : "") + '"></span>';
        })
        .join("") +
      "</span>" +
      '<span class="past__count" data-past-count>1 e 2 de ' + list.length + "</span>" +
      '<button class="past__btn" type="button" data-past-step="1" aria-controls="past-track" aria-label="Próximos projetos na lista"><i class="ph-light ph-arrow-right" aria-hidden="true"></i></button>' +
      "</div>" +
      "</div>" +
      '<p class="cases-more"><a class="link-arrow" href="desafios.html#projetos">Ver todos na lista de desafios <i class="ph-light ph-arrow-right" aria-hidden="true"></i></a></p>'
    );
  }

  function initPast(host) {
    var past = $("[data-past]", host);
    if (!past) return;
    var track = $(".past__track", past);
    var items = $$(".past__item", track);
    var dots = $$(".past__dot", past);
    var count = $("[data-past-count]", past);
    var prev = $('[data-past-step="-1"]', past);
    var next = $('[data-past-step="1"]', past);

    /* Ver o impacto para: os dois lados, Petrobras ou quem participou (lembrado no navegador) */
    var saved = store.get("ci-impacto-visao");
    var view = saved === "petro" || saved === "empresa" ? saved : "ambos";
    past.dataset.view = view;
    var segEl = $("[data-seg-impacto]", past);
    if (segEl) {
      var seg = createSeg(segEl, {
        onChange: function (v) {
          var apply = function () {
            past.dataset.view = v;
          };
          if (doc.startViewTransition && !reduceMotion.matches) doc.startViewTransition(apply);
          else apply();
          store.set("ci-impacto-visao", v);
          /* os números do lado escolhido sobem de novo */
          setTimeout(function () {
            items.forEach(function (it, k) {
              if (!vis[k]) return;
              $$("[data-countup]", it).forEach(function (n) {
                if (n.offsetParent !== null) animateCount(n);
              });
            });
          }, 60);
        },
      });
      seg.setValue(view, false);
    }

    /* Carrossel: só IntersectionObserver para saber quais cartões estão à vista */
    var vis = items.map(function (it, k) {
      return k < 2;
    });
    function paint() {
      var idx = [];
      vis.forEach(function (v, k) {
        if (v) idx.push(k);
      });
      if (!idx.length) return;
      var a = idx[0];
      var b = idx[idx.length - 1];
      var n = items.length;
      count.textContent = a === b ? a + 1 + " de " + n : b === a + 1 ? a + 1 + " e " + (b + 1) + " de " + n : a + 1 + " a " + (b + 1) + " de " + n;
      dots.forEach(function (d, k) {
        d.classList.toggle("is-on", vis[k]);
      });
      var hadFocus = doc.activeElement;
      prev.disabled = a === 0;
      next.disabled = b === n - 1;
      /* o botão que ficou desativado não prende o foco */
      if (hadFocus === prev && prev.disabled) next.focus();
      if (hadFocus === next && next.disabled) prev.focus();
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            vis[items.indexOf(e.target)] = e.intersectionRatio >= 0.6;
          });
          paint();
        },
        { root: track, threshold: [0, 0.6, 1] }
      );
      items.forEach(function (it) {
        io.observe(it);
      });
    }
    function step(d) {
      var gap = parseFloat(getComputedStyle(track).columnGap) || 16;
      var w = items[0].getBoundingClientRect().width + gap;
      track.scrollBy({ left: d * w, behavior: reduceMotion.matches ? "auto" : "smooth" });
    }
    past.addEventListener("click", function (e) {
      var b = e.target.closest("[data-past-step]");
      if (b && !b.disabled) step(+b.getAttribute("data-past-step"));
    });
    initCountUps(track);
  }

  /* ---------- Avaliação CSAT: os resultados anteriores ajudaram a seguir com o desafio? ----------
     Escala de 1 a 5; a nota CSAT é a porcentagem de respostas 4 e 5. Neste protótipo, a resposta fica
     no navegador (ci-csat) e é publicada como evento (ci:csat e dataLayer) para a análise da versão final. */
  var CSAT_ESCALA = [
    [1, "Nenhuma"],
    [2, "Pouca"],
    [3, "Média"],
    [4, "Grande"],
    [5, "Decisiva"],
  ];
  var CSAT_AJUDOU = ["Números de impacto", "Ganhos de quem participou", "Tempo até o resultado", "Depoimentos", "Casos do mesmo tema"];
  var CSAT_FALTOU = ["Casos do mesmo tema", "Mais números", "Valores investidos", "Contato com quem participou", "Casos reais, não ilustrativos"];
  function csatSeguir(closed) {
    return closed
      ? { q: "Vocês participariam de uma chamada parecida?", o: ["Sim", "Talvez", "Não"] }
      : { q: "Sua empresa vai seguir com este desafio?", o: ["Sim, vamos enviar proposta", "Ainda estamos avaliando", "Não desta vez"] };
  }
  function csatHTML(c, closed) {
    var sg = csatSeguir(closed);
    return (
      '<section class="csat" id="sua-opiniao" aria-labelledby="csat-t" data-csat>' +
      '<div class="csat__head"><span class="csat__icon" aria-hidden="true"><i class="ph-light ph-chat-circle-dots"></i></span>' +
      '<div><p class="csat__eyebrow">Sua opinião · menos de 1 minuto</p>' +
      '<h2 class="csat__title" id="csat-t">Os resultados anteriores ajudaram na sua decisão?</h2></div></div>' +
      '<form class="csat__form" data-csat-form novalidate>' +
      '<fieldset class="csat__scale"><legend>Qual a importância deles para sua empresa ' + (closed ? "decidir participar de chamadas como esta" : "seguir com este desafio") + "?</legend>" +
      '<div class="csat__opts">' +
      CSAT_ESCALA.map(function (o) {
        return '<label class="csat__opt"><input type="radio" name="csat-nota" value="' + o[0] + '"><span><strong>' + o[0] + "</strong>" + o[1] + "</span></label>";
      }).join("") +
      "</div>" +
      '<p class="csat__ends" aria-hidden="true"><span>Nenhuma importância</span><span>Foi decisivo</span></p>' +
      "</fieldset>" +
      '<div class="csat__more" data-csat-more hidden>' +
      '<fieldset class="csat__q"><legend>' + sg.q + "</legend>" +
      '<div class="csat__pills">' +
      sg.o
        .map(function (o) {
          return '<label class="csat__pill"><input type="radio" name="csat-seguir" value="' + esc(o) + '"><span>' + esc(o) + "</span></label>";
        })
        .join("") +
      "</div></fieldset>" +
      '<fieldset class="csat__q"><legend data-csat-motivos-t>O que mais ajudou?</legend><div class="csat__pills" data-csat-motivos></div></fieldset>' +
      '<div class="csat__q"><label class="csat__label" for="csat-txt">Quer contar mais? <span>(opcional)</span></label>' +
      '<textarea class="input csat__txt" id="csat-txt" name="csat-txt" rows="3" maxlength="400" placeholder="Ex.: queria ver mais casos de ' + esc(lower(c.tema)) + '"></textarea>' +
      '<p class="csat__count" aria-hidden="true"><span data-csat-count>0</span> de 400</p></div>' +
      '<div class="csat__actions"><button class="btn btn--primary btn--sm" type="submit">Enviar avaliação</button>' +
      '<p class="csat__privacy"><i class="ph-light ph-lock-simple" aria-hidden="true"></i>Resposta anônima. Neste protótipo, ela fica só neste navegador.</p></div>' +
      "</div>" +
      "</form>" +
      '<div class="csat__done" data-csat-done tabindex="-1" hidden></div>' +
      '<p class="csat__method"><i class="ph-light ph-info" aria-hidden="true"></i>As respostas ajudam a escolher os casos mostrados. A nota CSAT é a porcentagem de respostas 4 e 5.</p>' +
      "</section>"
    );
  }
  function initCsat(host, c, closed) {
    var box = $("[data-csat]", host);
    if (!box) return;
    var form = $("[data-csat-form]", box);
    var more = $("[data-csat-more]", box);
    var done = $("[data-csat-done]", box);
    var motivos = $("[data-csat-motivos]", box);
    var motivosT = $("[data-csat-motivos-t]", box);
    var txt = $("#csat-txt", box);
    var cnt = $("[data-csat-count]", box);
    var all = {};
    try {
      all = JSON.parse(store.get("ci-csat") || "{}") || {};
    } catch (e) {
      all = {};
    }
    function nota() {
      var r = form.querySelector('input[name="csat-nota"]:checked');
      return r ? +r.value : 0;
    }
    /* "O que mais ajudou?" (4 e 5) ou "O que faltou?" (1 a 3), mantendo o que já foi marcado */
    function paintMotivos() {
      var good = nota() >= 4;
      var keep = $$('input[name="csat-motivo"]:checked', motivos).map(function (i) {
        return i.value;
      });
      motivosT.textContent = good ? "O que mais ajudou? (opcional)" : "O que faltou? (opcional)";
      motivos.innerHTML = (good ? CSAT_AJUDOU : CSAT_FALTOU)
        .map(function (o) {
          return (
            '<label class="csat__pill csat__pill--check"><input type="checkbox" name="csat-motivo" value="' + esc(o) + '"' + (keep.indexOf(o) !== -1 ? " checked" : "") + ">" +
            "<span>" + esc(o) + "</span></label>"
          );
        })
        .join("");
    }
    function openMore() {
      if (!more.hidden) return;
      more.hidden = false;
      requestAnimationFrame(function () {
        more.classList.add("is-in");
      });
    }
    function showDone(r, focus) {
      var o = CSAT_ESCALA[r.nota - 1];
      var go = !closed && r.nota >= 4 && /^Sim/.test(r.seguir || "");
      done.innerHTML =
        '<span class="csat__done-icon" aria-hidden="true"><i class="ph-light ph-check"></i></span>' +
        "<div>" +
        '<p class="csat__done-title">Obrigado pela avaliação.</p>' +
        '<p class="csat__done-text">Você deu <strong>' + r.nota + " de 5</strong> (" + lower(o[1]) + (r.nota === 5 ? "" : " importância") + ")" +
        (r.seguir ? " e respondeu: " + esc(lower(r.seguir)) : "") + ".</p>" +
        '<div class="csat__done-actions">' +
        (go ? '<a class="btn btn--primary btn--sm" href="' + proposalHref(c) + '">Enviar proposta</a>' : "") +
        '<button class="btn btn--secondary btn--sm" type="button" data-csat-edit>Alterar resposta</button></div>' +
        "</div>";
      form.hidden = true;
      done.hidden = false;
      box.classList.add("is-done");
      if (focus) done.focus();
    }
    function prefill(r) {
      var n = form.querySelector('input[name="csat-nota"][value="' + r.nota + '"]');
      if (n) n.checked = true;
      paintMotivos();
      $$('input[name="csat-seguir"]', form).forEach(function (i) {
        i.checked = i.value === r.seguir;
      });
      $$('input[name="csat-motivo"]', form).forEach(function (i) {
        i.checked = (r.motivos || []).indexOf(i.value) !== -1;
      });
      txt.value = r.comentario || "";
      cnt.textContent = txt.value.length;
      more.hidden = false;
      more.classList.add("is-in");
    }
    form.addEventListener("change", function (e) {
      if (e.target.name === "csat-nota") {
        paintMotivos();
        openMore();
      }
    });
    txt.addEventListener("input", function () {
      cnt.textContent = txt.value.length;
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = nota();
      if (!n) {
        form.querySelector('input[name="csat-nota"]').focus();
        return;
      }
      var seguir = form.querySelector('input[name="csat-seguir"]:checked');
      var r = {
        nota: n,
        seguir: seguir ? seguir.value : "",
        motivos: $$('input[name="csat-motivo"]:checked', form).map(function (i) {
          return i.value;
        }),
        comentario: txt.value.trim(),
        data: isoDate(new Date()),
      };
      all[c.id] = r;
      store.set("ci-csat", JSON.stringify(all));
      var past = $("[data-past]", host);
      var detail = {
        desafio: c.id,
        modulo: c.modulo,
        nota: r.nota,
        satisfeito: r.nota >= 4,
        seguir: r.seguir,
        motivos: r.motivos,
        comentario: r.comentario,
        casosAbertos: CI.casesOpened || 0,
        visao: past ? past.dataset.view : "",
      };
      try {
        window.dispatchEvent(new CustomEvent("ci:csat", { detail: detail }));
      } catch (err) {
        /* navegador sem CustomEvent: segue sem o evento */
      }
      /* para a análise: sem o comentário livre, que pode ter dados pessoais */
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: "csat_resultados_anteriores",
        desafio: c.id,
        modulo: c.modulo,
        nota: r.nota,
        satisfeito: r.nota >= 4,
        seguir: r.seguir,
        motivos: r.motivos.join("|"),
        casos_abertos: detail.casosAbertos,
      });
      showDone(r, true);
    });
    done.addEventListener("click", function (e) {
      if (!e.target.closest("[data-csat-edit]")) return;
      done.hidden = true;
      form.hidden = false;
      box.classList.remove("is-done");
      var n = form.querySelector('input[name="csat-nota"]:checked') || form.querySelector('input[name="csat-nota"]');
      n.focus();
    });
    paintMotivos();
    if (all[c.id] && all[c.id].nota) {
      prefill(all[c.id]);
      showDone(all[c.id], false);
    }
  }

  /* Quando um grupo tem menos de 3 desafios, o espaço vira um atalho para a lista */
  function moreCardHTML(href, label) {
    return (
      '<li class="pcard pcard--more" style="--col:2"><a class="pcard__link" href="' + href + '">' +
      '<span class="pcard__more-icon" aria-hidden="true"><i class="ph-light ph-squares-four"></i></span>' +
      '<span class="pcard__body"><span class="pcard__title">' + label + "</span>" +
      '<span class="pcard__btn">Abrir a lista <i class="ph-light ph-arrow-right" aria-hidden="true"></i></span></span></a></li>'
    );
  }

  function groupHTML(label, text, cards) {
    return (
      '<div class="sgroup"><h3 class="sgroup__label">' + label + "</h3>" +
      '<p class="sgroup__text">' + text + "</p>" +
      '<ul class="sgrid">' + cards + "</ul></div>"
    );
  }

  function showcaseSkeletonHTML() {
    var one = '<li class="pcard pcard--skeleton"><span class="skel skel--dark"></span></li>';
    return (
      '<div class="sgroup" aria-hidden="true"><span class="skel skel--dark skel--label"></span>' +
      '<span class="skel skel--dark skel--text-2"></span>' +
      '<ul class="sgrid">' + one + one + one + "</ul></div>"
    );
  }

  function skeletonHTML(n) {
    var one =
      '<div class="card card--skeleton" aria-hidden="true"><div class="shell"><div class="core">' +
      '<div class="skel skel--row"><span class="skel skel--pill"></span><span class="skel skel--pill-sm"></span></div>' +
      '<div class="skel skel--title"></div><div class="skel skel--title-2"></div>' +
      '<div class="skel skel--text"></div><div class="skel skel--text-2"></div>' +
      '<div class="skel-foot"><span class="skel skel--num"></span><span class="skel skel--text"></span></div>' +
      "</div></div></div>";
    var out = "";
    for (var i = 0; i < n; i++) out += one;
    return out;
  }

  function stateHTML(o) {
    var kind = o.kind || "vazio";
    return (
      '<div class="state state--' + kind + '" role="' + (kind === "erro" ? "alert" : "status") + '"><div class="shell"><div class="core">' +
      '<span class="state__icon"><i class="ph-light ph-' + o.icon + '" aria-hidden="true"></i></span>' +
      '<h3 class="title-md">' + o.title + "</h3>" +
      "<p>" + o.text + "</p>" +
      (o.actions ? '<div class="state__actions">' + o.actions + "</div>" : "") +
      "</div></div></div>"
    );
  }

  /* ---------- Toast ---------- */
  function toast(msg, icon) {
    var region = $("[data-toasts]");
    if (!region) return;
    var t = doc.createElement("div");
    t.className = "toast";
    t.innerHTML = '<i class="ph-light ph-' + (icon || "check-circle") + '" aria-hidden="true"></i><span>' + esc(msg) + "</span>";
    region.appendChild(t);
    setTimeout(function () {
      t.classList.add("is-leaving");
      setTimeout(function () {
        t.remove();
      }, 220);
    }, 2600);
  }
  CI.toast = toast;

  /* ---------- Botão ocupado ---------- */
  function setBusy(btn, label) {
    var l = $(".btn__label", btn) || btn;
    if (label) {
      btn.dataset.label = l.textContent;
      l.textContent = label;
      btn.classList.add("is-busy");
      btn.setAttribute("aria-busy", "true");
    } else {
      l.textContent = btn.dataset.label || l.textContent;
      btn.classList.remove("is-busy");
      btn.removeAttribute("aria-busy");
    }
  }

  /* ---------- Erros de campo ---------- */
  function setFieldError(input, msg) {
    var wrap = input.closest(".field") || input.closest(".check-wrap");
    if (!wrap) return;
    var err = $(".field__error", wrap);
    wrap.classList.toggle("is-invalid", !!msg);
    var label = input.closest(".check");
    if (label) label.classList.toggle("is-invalid", !!msg);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (err) {
      err.hidden = !msg;
      err.innerHTML = msg ? '<i class="ph-light ph-warning-circle" aria-hidden="true"></i>' + esc(msg) : "";
    }
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function emailError(v) {
    v = v.trim();
    if (!v) return "Informe seu e-mail.";
    if (!EMAIL_RE.test(v)) return "Confira o formato do e-mail, por exemplo nome@empresa.com.br.";
    return "";
  }

  /* ---------- Navegação ---------- */
  function initNav() {
    var header = $("[data-nav]");
    if (!header) return;

    /* Home, no topo: header Petrobras sobre o vídeo ("bar"). Ao rolar, ou com o menu aberto,
       e nas páginas internas: ilha flutuante ("island"). */
    var onHero = header.classList.contains("site-header--hero");
    function syncLook() {
      var bar = header.classList.contains("site-header--hero") && header.dataset.state === "top" && header.dataset.menu !== "open";
      header.dataset.look = bar ? "bar" : "island";
    }
    var sentinel = $("[data-top-sentinel]");
    if (sentinel && "IntersectionObserver" in window) {
      var first = true;
      new IntersectionObserver(function (entries) {
        header.dataset.state = entries[0].isIntersecting ? "top" : "solid";
        syncLook();
        if (first && onHero) {
          first = false;
          /* só anima as trocas seguintes, nunca o estado inicial */
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              header.classList.add("is-ready");
            });
          });
        }
      }).observe(sentinel);
    }
    syncLook();

    var toggle = $(".nav__toggle", header);
    var menu = $("#menu");
    if (!toggle || !menu) return;
    var outside = $$("main, footer");

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      menu.classList.toggle("is-open", open);
      if (open) menu.removeAttribute("inert");
      else menu.setAttribute("inert", "");
      outside.forEach(function (el) {
        el.inert = open;
      });
      header.dataset.menu = open ? "open" : "closed";
      syncLook();
      root.classList.toggle("is-locked", open);
      if (open) {
        var first = $("a", menu);
        if (first) first.focus({ preventScroll: true });
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 1024px)").addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  /* ---------- Tamanho do texto (A- / A+), como no site da Petrobras ---------- */
  function initFontSize() {
    var steps = [87.5, 100, 112.5, 125];
    var saved = Number(store.get("ci-font"));
    var i = steps.indexOf(saved);
    if (i < 0) i = 1;
    var labels = $$("[data-font-label]");
    var buttons = $$("[data-font-step]");
    if (!buttons.length) return;
    function apply() {
      var v = steps[i];
      root.style.fontSize = v === 100 ? "" : v + "%";
      labels.forEach(function (l) {
        l.textContent = String(v).replace(".", ",") + "%";
      });
      buttons.forEach(function (b) {
        var step = Number(b.dataset.fontStep);
        b.disabled = (step < 0 && i === 0) || (step > 0 && i === steps.length - 1);
      });
      store.set("ci-font", String(v));
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        i = Math.max(0, Math.min(steps.length - 1, i + Number(b.dataset.fontStep)));
        apply();
      });
    });
    apply();
  }

  /* ---------- Ondas da seção do mar: animam só quando visíveis ---------- */
  function initSeaWaves() {
    var sea = $("[data-sea]");
    if (!sea || !("IntersectionObserver" in window)) return;
    sea.classList.add("is-paused");
    new IntersectionObserver(
      function (entries) {
        sea.classList.toggle("is-paused", !entries[0].isIntersecting);
      },
      { rootMargin: "120px 0px" }
    ).observe(sea);
  }

  /* ---------- Revelação no scroll ---------- */
  function initReveal() {
    $$("[data-stagger]").forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (child, i) {
        child.style.setProperty("--i", i);
      });
    });
    var els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) {
        el.classList.add("is-in");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- Vídeos de fundo (hero e mar): só tocam visíveis, um botão pausa todos ---------- */
  function initBgVideos() {
    var videos = $$("video[data-src-lg]");
    if (!videos.length) return;
    var buttons = $$("[data-video-toggle]");
    var probe = videos[0];
    /* H.264 quando houver suporte; VP9/WebM como alternativa */
    var ext = probe.canPlayType('video/mp4; codecs="avc1.640028"') ? ".mp4" : probe.canPlayType('video/webm; codecs="vp9"') ? ".webm" : "";
    if (!ext) {
      buttons.forEach(function (b) {
        b.hidden = true;
      });
      return;
    }
    var small = window.matchMedia("(max-width: 767px)").matches;
    var saveData = navigator.connection && navigator.connection.saveData;
    var userPaused = reduceMotion.matches || !!saveData;
    var visible = new Map();

    function load(v) {
      if (!v.getAttribute("src")) {
        v.src = (small ? v.dataset.srcSm : v.dataset.srcLg) + ext;
        v.defaultPlaybackRate = 0.8;
        v.playbackRate = 0.8;
      }
    }
    function sync(v) {
      if (userPaused || !visible.get(v)) {
        v.pause();
        return;
      }
      load(v);
      var p = v.play();
      if (p && p.catch) {
        p.catch(function (err) {
          /* autoplay bloqueado (modo economia, política do navegador): botão passa a "reproduzir" */
          if (err && err.name === "NotAllowedError" && !userPaused) {
            userPaused = true;
            paint();
          }
        });
      }
    }
    function paint() {
      buttons.forEach(function (b) {
        b.setAttribute("aria-label", userPaused ? "Reproduzir vídeos de fundo" : "Pausar vídeos de fundo");
        $("i", b).className = "ph-light " + (userPaused ? "ph-play" : "ph-pause");
      });
    }

    videos.forEach(function (v) {
      visible.set(v, false);
      v.addEventListener("playing", function () {
        v.classList.add("is-playing");
      });
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            visible.set(e.target, e.isIntersecting);
            sync(e.target);
          });
        },
        { rootMargin: "200px 0px" }
      );
      videos.forEach(function (v) {
        io.observe(v);
      });
    } else {
      videos.forEach(function (v) {
        visible.set(v, true);
        sync(v);
      });
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        userPaused = !userPaused;
        paint();
        videos.forEach(sync);
      });
    });
    paint();
  }

  /* ---------- Filtro segmentado com recorte animado ---------- */
  function createSeg(el, opts) {
    var inner = $(".seg__inner", el);
    var track = $(".seg__track", el);
    var layer = $(".seg__active", el);
    function buttons() {
      return $$(".seg__btn", track);
    }
    function sync() {
      layer.innerHTML = track.innerHTML;
      $$(".seg__btn", layer).forEach(function (b) {
        b.setAttribute("tabindex", "-1");
        b.removeAttribute("aria-pressed");
        b.removeAttribute("aria-controls");
      });
    }
    function place(animate) {
      var active = $('[aria-pressed="true"]', track) || buttons()[0];
      if (!active) return;
      var l = active.offsetLeft;
      var r = Math.max(0, inner.offsetWidth - l - active.offsetWidth);
      if (!animate) layer.style.transition = "none";
      layer.style.clipPath = "inset(0 " + r + "px 0 " + l + "px round 999px)";
      if (!animate) {
        void layer.offsetWidth;
        layer.style.transition = "";
      }
      if (l < el.scrollLeft || l + active.offsetWidth > el.scrollLeft + el.clientWidth) {
        el.scrollTo({ left: Math.max(0, l - 24), behavior: reduceMotion.matches || !animate ? "auto" : "smooth" });
      }
    }
    function setValue(v, animate) {
      buttons().forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.value === v));
      });
      place(animate);
    }
    function setCounts(counts) {
      buttons().forEach(function (b) {
        var c = $(".seg__count", b);
        if (c) c.textContent = counts[b.dataset.value] || 0;
      });
      sync();
      place(false);
    }
    track.addEventListener("click", function (e) {
      var b = e.target.closest(".seg__btn");
      if (!b || b.getAttribute("aria-pressed") === "true") return;
      setValue(b.dataset.value, true);
      if (opts && opts.onChange) opts.onChange(b.dataset.value);
    });
    sync();
    place(false);
    window.addEventListener(
      "resize",
      function () {
        place(false);
      },
      { passive: true }
    );
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(function () {
        place(false);
      });
    }
    return { setValue: setValue, setCounts: setCounts };
  }

  function countByModule(list) {
    var counts = { "": list.length };
    CI.ordemModulos.forEach(function (k) {
      counts[k] = list.filter(function (c) {
        return c.modulo === k;
      }).length;
    });
    return counts;
  }

  function byDeadline(a, b) {
    var ca = a.prazoDias < 0;
    var cb = b.prazoDias < 0;
    if (ca !== cb) return ca ? 1 : -1;
    return ca ? b.prazoDias - a.prazoDias : a.prazoDias - b.prazoDias;
  }

  /* ---------- Home: desafios abertos ---------- */
  function initHome() {
    var list = $("[data-home-list]");
    if (!list) return;
    var open = CI.desafios
      .filter(function (c) {
        return c.prazoDias >= 0;
      })
      .sort(byDeadline);
    var current = "";
    var loaded = false;
    var allLink = $("[data-home-all]");
    var summary = $("[data-home-summary]");

    var seg = createSeg($('[data-seg="home"]'), {
      onChange: function (v) {
        current = v;
        render();
      },
    });
    seg.setCounts(countByModule(open));

    if (summary) {
      var urgent = open.filter(function (c) {
        return status(c).key === "prazo";
      }).length;
      summary.innerHTML =
        "Agora são <strong>" + open.length + " chamadas abertas</strong>" +
        (urgent ? ", e <strong>" + urgent + (urgent === 1 ? " encerra" : " encerram") + " nos próximos 10 dias</strong>" : "") +
        '. As já encerradas ficam na <a href="desafios.html?status=todos">lista completa de desafios</a>.';
    }

    /* o botão do rodapé acompanha o filtro */
    function paintAll(n) {
      if (!allLink) return;
      var nome = current ? CI.modulos[current].nome : "";
      var label = !n
        ? "Ver todos os desafios"
        : current
        ? n === 1
          ? "Ver o desafio de " + nome
          : "Ver os " + n + " desafios de " + nome
        : n === 1
        ? "Ver o desafio aberto"
        : "Ver os " + n + " desafios abertos";
      allLink.firstChild.nodeValue = label + " ";
      allLink.href = current && n ? "desafios.html?modulo=" + current : "desafios.html";
    }

    function render() {
      if (!loaded) return;
      var items = open.filter(function (c) {
        return !current || c.modulo === current;
      });
      paintAll(items.length);
      if (!items.length) {
        var nome = CI.modulos[current].nome;
        list.innerHTML = stateHTML({
          icon: "calendar-blank",
          title: "Nenhuma chamada aberta em " + esc(nome) + " agora",
          text: "Novas chamadas são publicadas ao longo do ano. Cadastre seu e-mail e avisamos quando abrir uma no seu tema.",
          actions:
            '<a class="btn btn--secondary btn--sm" href="#avisos">Receber avisos</a>' +
            '<a class="btn btn--secondary btn--sm" href="desafios.html?modulo=' + current + '&amp;status=todos">Ver chamadas encerradas</a>',
        });
        return;
      }
      var nomeMod = current ? CI.modulos[current].nome : "";
      var listHref = current ? "desafios.html?modulo=" + current : "desafios.html";
      var first = items.slice(0, 3);
      var rest = items.slice(3);
      var recent = rest
        .slice()
        .sort(function (a, b) {
          return (a.publicadoDias || 0) - (b.publicadoDias || 0);
        })
        .slice(0, 3);
      var more = function (n) {
        return n < 3 ? moreCardHTML(listHref, current ? "Ver todos os desafios de " + esc(nomeMod) : "Ver todos os desafios") : "";
      };
      var html = groupHTML(
        current && !rest.length ? "Chamadas abertas em " + esc(nomeMod) : "Encerram primeiro",
        current && !rest.length ? "Do prazo mais próximo para o mais distante." : "As propostas destas chamadas fecham antes. Vale começar por elas.",
        first.map(photoCardHTML).join("") + (rest.length ? "" : more(first.length))
      );
      if (recent.length) {
        html += groupHTML(
          "Publicadas recentemente",
          "Chamadas abertas há menos tempo, com mais prazo para preparar a proposta.",
          recent
            .map(function (c, i) {
              return photoCardHTML(c, i + 3);
            })
            .join("") + more(recent.length)
        );
      }
      list.innerHTML = html;
      revealCards(list);
    }

    list.setAttribute("aria-busy", "true");
    list.innerHTML = showcaseSkeletonHTML();
    setTimeout(function () {
      loaded = true;
      list.removeAttribute("aria-busy");
      render();
    }, 650);
  }

  /* ---------- Jornada ---------- */
  function initSteps() {
    var ol = $("[data-steps]");
    if (!ol) return;
    var steps = $$(".step", ol);
    function activate() {
      ol.style.setProperty("--p", 1);
      steps.forEach(function (s, i) {
        if (reduceMotion.matches) s.classList.add("is-active");
        else
          setTimeout(function () {
            s.classList.add("is-active");
          }, 80 + i * (1300 / Math.max(1, steps.length - 1)));
      });
    }
    if (!("IntersectionObserver" in window)) return activate();
    var io = new IntersectionObserver(
      function (entries) {
        if (entries[0].isIntersecting) {
          activate();
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(ol);
  }

  /* ---------- Faixa de temas ---------- */
  function initMarquee() {
    $$("[data-marquee]").forEach(function (m) {
      var track = $(".marquee__track", m);
      var group = $(".marquee__group", m);
      if (!track || !group) return;
      var clone = group.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      $$("a", clone).forEach(function (a) {
        a.setAttribute("tabindex", "-1");
      });
      track.appendChild(clone);
    });
  }

  /* ---------- Dúvidas: abas verticais no desktop, details no mobile ---------- */
  function initFaq() {
    var wrap = $("[data-faq]");
    if (!wrap) return;
    var items = $$("details", wrap).map(function (d) {
      return { q: $(".faq-q", d).textContent.trim(), a: $(".faq-details__body", d).innerHTML, icon: d.dataset.icon || "question" };
    });
    if (!items.length) return;
    var n = items.length;
    var current = 0;

    var faq = doc.createElement("div");
    faq.className = "faq";
    faq.innerHTML =
      '<div class="faq__list" role="tablist" aria-orientation="vertical" aria-label="Perguntas frequentes">' +
      items
        .map(function (it, i) {
          return (
            '<button class="faq__q" type="button" role="tab" id="faq-tab-' + i + '" aria-controls="faq-panel" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' +
            '<span class="faq__qicon" aria-hidden="true"><i class="ph-light ph-' + it.icon + '"></i></span>' +
            '<span class="faq__qtext">' + esc(it.q) + "</span>" +
            '<i class="ph-light ph-arrow-right faq__arrow" aria-hidden="true"></i></button>'
          );
        })
        .join("") +
      "</div>" +
      '<div class="faq__panel" role="tabpanel" id="faq-panel" aria-labelledby="faq-tab-0" tabindex="0">' +
      '<div class="faq__bar">' +
      '<div class="faq__nav">' +
      '<button class="faq__step" type="button" data-step="-1" aria-label="Pergunta anterior"><i class="ph-light ph-arrow-left" aria-hidden="true"></i></button>' +
      '<button class="faq__step" type="button" data-step="1" aria-label="Próxima pergunta"><i class="ph-light ph-arrow-right" aria-hidden="true"></i></button>' +
      "</div></div>" +
      '<div class="faq__body" data-faq-body></div>' +
      "</div>";
    wrap.insertBefore(faq, wrap.firstChild);

    var tabs = $$(".faq__q", faq);
    var panel = $('[role="tabpanel"]', faq);
    var body = $("[data-faq-body]", faq);
    function show(i, focus) {
      current = i;
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", String(i === j));
        t.tabIndex = i === j ? 0 : -1;
      });
      panel.setAttribute("aria-labelledby", tabs[i].id);
      body.innerHTML =
        '<div class="faq__answer">' +
        '<i class="faq__mark ph-light ph-' + items[i].icon + '" aria-hidden="true"></i>' +
        '<h3 class="title-lg">' + esc(items[i].q) + "</h3>" + items[i].a + "</div>";
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        show(i);
      });
    });
    $$("[data-step]", faq).forEach(function (b) {
      b.addEventListener("click", function () {
        show((current + Number(b.dataset.step) + n) % n);
      });
    });
    $(".faq__list", faq).addEventListener("keydown", function (e) {
      var i = tabs.indexOf(doc.activeElement);
      if (i < 0) return;
      var k = null;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") k = (i + 1) % n;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") k = (i - 1 + n) % n;
      else if (e.key === "Home") k = 0;
      else if (e.key === "End") k = n - 1;
      if (k !== null) {
        e.preventDefault();
        show(k, true);
      }
    });
    show(0);
  }

  /* ---------- Avisos por e-mail ---------- */
  function initNewsletter() {
    var form = $("[data-newsletter]");
    if (!form) return;
    var email = form.elements.email;
    var success = $("[data-newsletter-success]");
    var btn = $('[type="submit"]', form);
    var mail = $("[data-mail]");

    function chosen() {
      return $$('input[name="tema"]:checked', form).map(function (i) {
        return i.value;
      });
    }
    function joinPt(a) {
      return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a[a.length - 1];
    }
    /* A prévia mostra um aviso real do tema escolhido (ou o próximo prazo, sem escolha) */
    function paintPreview(animate) {
      if (!mail) return;
      var temas = chosen();
      var pick = CI.desafios
        .filter(function (c) {
          return c.prazoDias >= 0 && (!temas.length || temas.indexOf(c.tema) !== -1);
        })
        .sort(byDeadline)[0];
      $("[data-mail-subject]", mail).textContent = pick ? "Novo desafio aberto em " + pick.tema : "Avisos de " + temas[0];
      $("[data-mail-title]", mail).textContent = pick ? pick.titulo : "Quando abrir uma chamada neste tema, ela chega assim: resumo, prazo e link.";
      $("[data-mail-meta]", mail).textContent = pick
        ? CI.modulos[pick.modulo].nome + " · propostas até " + fmtShort(addDays(pick.prazoDias))
        : "Nenhuma chamada aberta neste tema agora";
      if (animate && !reduceMotion.matches) {
        mail.classList.remove("is-swap");
        void mail.offsetWidth;
        mail.classList.add("is-swap");
      }
    }

    form.addEventListener("change", function (e) {
      if (e.target.name === "tema") paintPreview(true);
    });
    paintPreview(false);

    email.addEventListener("input", function () {
      if (email.getAttribute("aria-invalid") === "true") setFieldError(email, emailError(email.value));
    });
    email.addEventListener("blur", function () {
      if (email.value.trim()) setFieldError(email, emailError(email.value));
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = emailError(email.value);
      setFieldError(email, msg);
      if (msg) {
        email.focus();
        return;
      }
      setBusy(btn, "Enviando…");
      setTimeout(function () {
        var temas = chosen();
        setBusy(btn, false);
        $("[data-success-email]", success).textContent = email.value.trim();
        $("[data-success-topics]", success).textContent = temas.length ? "sobre " + joinPt(temas) : "sobre todos os temas";
        form.hidden = true;
        success.hidden = false;
        success.focus();
      }, 700);
    });
    $("[data-newsletter-reset]", success).addEventListener("click", function () {
      success.hidden = true;
      form.hidden = false;
      form.reset();
      setFieldError(email, "");
      paintPreview(false);
      email.focus();
    });
  }

  /* ---------- Lista completa de desafios ---------- */
  function matches(c, q) {
    if (!q) return true;
    var hay = norm([c.titulo, c.resumo, c.area, c.tema, CI.modulos[c.modulo].nome].join(" "));
    return norm(q)
      .split(/\s+/)
      .filter(Boolean)
      .every(function (w) {
        return hay.indexOf(w) !== -1;
      });
  }

  function initListing() {
    var page = $("[data-listing]");
    if (!page) return;
    var params = new URLSearchParams(location.search);
    var state = {
      q: (params.get("q") || "").trim(),
      modulo: CI.modulos[params.get("modulo")] ? params.get("modulo") : "",
      area: params.get("area") || "",
      status: params.get("status") === "todos" ? "todos" : "abertos",
      ordem: params.get("ordem") === "recentes" ? "recentes" : "prazo",
    };
    var simulateError = params.get("simular") === "erro";

    var list = $("[data-list]");
    var count = $("[data-count]");
    var form = $("[data-filters]");
    var q = $("#f-q");
    var clear = $("[data-clear-q]");
    var area = $("#f-area");
    var ordem = $("#f-ordem");
    var abertos = $("#f-abertos");

    var areas = CI.desafios
      .map(function (c) {
        return c.area;
      })
      .filter(function (a, i, arr) {
        return arr.indexOf(a) === i;
      })
      .sort(function (a, b) {
        return a.localeCompare(b, "pt-BR");
      });
    area.insertAdjacentHTML(
      "beforeend",
      areas
        .map(function (a) {
          return '<option value="' + esc(a) + '">' + esc(a) + "</option>";
        })
        .join("")
    );
    if (areas.indexOf(state.area) === -1) state.area = "";

    q.value = state.q;
    area.value = state.area;
    ordem.value = state.ordem;
    abertos.checked = state.status === "abertos";
    clear.hidden = !state.q;

    var seg = createSeg($('[data-seg="listing"]'), {
      onChange: function (v) {
        state.modulo = v;
        update();
      },
    });
    seg.setValue(state.modulo, false);

    var loaded = false;

    function pool() {
      return CI.desafios.filter(function (c) {
        return (state.status === "todos" || c.prazoDias >= 0) && (!state.area || c.area === state.area) && matches(c, state.q);
      });
    }

    function syncURL() {
      var p = new URLSearchParams();
      if (state.q) p.set("q", state.q);
      if (state.modulo) p.set("modulo", state.modulo);
      if (state.area) p.set("area", state.area);
      if (state.status === "todos") p.set("status", "todos");
      if (state.ordem === "recentes") p.set("ordem", "recentes");
      var qs = p.toString();
      try {
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
      } catch (e) {
        /* file:// em alguns navegadores */
      }
    }

    function emptyHTML() {
      var title = state.q ? "Nenhum desafio encontrado para “" + esc(state.q) + "”" : "Nenhum desafio com esses filtros";
      var text = state.status === "abertos" ? "Tente outro termo, troque o módulo ou inclua as chamadas encerradas." : "Tente outro termo ou troque o módulo.";
      var actions = '<button class="btn btn--secondary btn--sm" type="button" data-reset>Limpar filtros</button>';
      if (state.status === "abertos") actions += '<button class="btn btn--secondary btn--sm" type="button" data-include-closed>Incluir encerrados</button>';
      return stateHTML({ icon: "magnifying-glass", title: title, text: text, actions: actions });
    }

    /* Projetos anteriores: seguem o módulo do filtro (os dele aparecem primeiro) */
    var casesHost = $("[data-cases]");
    var casesNote = $("[data-cases-note]");
    var casesFor = null;
    function paintCases() {
      if (!casesHost || casesFor === state.modulo) return;
      var first = casesFor === null;
      casesFor = state.modulo;
      casesHost.innerHTML = sortedCases(state.modulo)
        .map(function (p, i) {
          return caseCardHTML(p, i);
        })
        .join("");
      initCountUps(casesHost);
      casesHost.classList.toggle("is-new", !first);
      if (casesNote) {
        casesNote.innerHTML = state.modulo ? "Os projetos de <strong>" + esc(CI.modulos[state.modulo].nome) + "</strong> aparecem primeiro, como no filtro acima." : "";
        casesNote.hidden = !state.modulo;
      }
    }

    function update() {
      syncURL();
      paintCases();
      if (!loaded) return;
      var base = pool();
      seg.setCounts(countByModule(base));
      var items = base.filter(function (c) {
        return !state.modulo || c.modulo === state.modulo;
      });
      items.sort(
        state.ordem === "recentes"
          ? function (a, b) {
              return a.publicadoDias - b.publicadoDias;
            }
          : byDeadline
      );
      var n = items.length;
      var word = n === 1 ? "desafio" : "desafios";
      var suffix = state.status === "abertos" ? (n === 1 ? " aberto" : " abertos") : "";
      count.textContent = n + " " + word + suffix;
      list.innerHTML = n ? items.map(cardHTML).join("") : emptyHTML();
    }

    function load(fail) {
      loaded = false;
      count.textContent = "Carregando desafios…";
      list.setAttribute("aria-busy", "true");
      list.innerHTML = skeletonHTML(6);
      setTimeout(function () {
        list.removeAttribute("aria-busy");
        if (fail) {
          count.textContent = "";
          list.innerHTML = stateHTML({
            kind: "erro",
            icon: "warning-circle",
            title: "Não foi possível carregar os desafios",
            text: "Verifique sua conexão e tente novamente. Se o problema continuar, escreva para canal.startups@petrobras.com.br.",
            actions: '<button class="btn btn--primary btn--sm" type="button" data-retry>Tentar novamente</button>',
          });
          return;
        }
        loaded = true;
        update();
      }, 650);
    }

    function reset() {
      state.q = "";
      state.modulo = "";
      state.area = "";
      state.status = "abertos";
      q.value = "";
      area.value = "";
      abertos.checked = true;
      clear.hidden = true;
      seg.setValue("", true);
      update();
      q.focus();
    }

    list.addEventListener("click", function (e) {
      if (e.target.closest("[data-reset]")) reset();
      else if (e.target.closest("[data-include-closed]")) {
        abertos.checked = false;
        state.status = "todos";
        update();
      } else if (e.target.closest("[data-retry]")) load(false);
    });

    var timer;
    q.addEventListener("input", function () {
      clear.hidden = !q.value;
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = q.value.trim();
        update();
      }, 180);
    });
    clear.addEventListener("click", function () {
      q.value = "";
      clear.hidden = true;
      state.q = "";
      update();
      q.focus();
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearTimeout(timer);
      state.q = q.value.trim();
      update();
    });
    area.addEventListener("change", function () {
      state.area = area.value;
      update();
    });
    ordem.addEventListener("change", function () {
      state.ordem = ordem.value;
      update();
    });
    abertos.addEventListener("change", function () {
      state.status = abertos.checked ? "abertos" : "todos";
      update();
    });

    update();
    load(simulateError);
    if (params.get("buscar")) {
      q.focus();
    }
  }

  /* ---------- Detalhe do desafio ---------- */
  function getSaved() {
    try {
      var v = JSON.parse(store.get("ci-salvos") || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  }

  /* Primeira letra maiúscula ou minúscula, para encaixar textos dos dados numa frase */
  function cap(t) {
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }
  function lower(t) {
    return t ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  }

  function initDetail() {
    var host = $("[data-detail]");
    if (!host) return;
    var id = new URLSearchParams(location.search).get("id");
    var c = id
      ? CI.desafios.find(function (x) {
          return x.id === id;
        })
      : CI.desafios[0];

    if (!c) {
      doc.title = "Desafio não encontrado · Conexões para Inovação";
      var hdr = $("[data-nav]");
      if (hdr) {
        hdr.classList.remove("site-header--hero");
        hdr.dataset.look = "island";
      }
      host.innerHTML =
        '<div class="container page-head">' +
        stateHTML({
          icon: "magnifying-glass",
          title: "Não encontramos este desafio",
          text: "O endereço pode estar incompleto ou a chamada foi removida. Veja a lista com todos os desafios do programa.",
          actions: '<a class="btn btn--primary btn--sm" href="desafios.html">Ver desafios</a><a class="btn btn--secondary btn--sm" href="index.html">Ir para o início</a>',
        }) +
        "</div>";
      return;
    }

    CI.current = c;
    var m = CI.modulos[c.modulo];
    var s = status(c);
    var prazo = addDays(c.prazoDias);
    var pub = addDays(-c.publicadoDias);
    var closed = s.key === "encerrado";
    var cd = countdown(c);
    var nextUrl = proposalHref(c);

    doc.title = c.titulo + " · Conexões para Inovação";

    var related = CI.desafios
      .filter(function (x) {
        return x !== c && x.prazoDias >= 0;
      })
      .sort(function (a, b) {
        var sa = a.modulo === c.modulo ? 0 : 1;
        var sb = b.modulo === c.modulo ? 0 : 1;
        return sa - sb || a.prazoDias - b.prazoDias;
      })
      .slice(0, 3);

    var cta = closed
      ? '<span class="btn btn--secondary btn--block" aria-disabled="true">Inscrições encerradas</span>'
      : '<a class="btn btn--primary btn--icon btn--block" href="' + nextUrl + '"><span class="btn__label">Enviar proposta</span><span class="btn__icon"><i class="ph-light ph-arrow-right" aria-hidden="true"></i></span></a>';

    /* Linha do tempo: marcos em dias a partir de hoje; "Hoje" fica entre o último marco passado e o próximo */
    var inicio = { aquisicao: "Início do teste", transferencia: "Início da licença" }[c.modulo] || "Início dos projetos";
    var marcos = [
      { d: -c.publicadoDias, label: "Publicação da chamada" },
      { d: c.prazoDias, label: "Fim das inscrições" },
      { d: c.prazoDias + 30, label: "Resultado preliminar", prev: true },
      { d: c.prazoDias + 75, label: inicio, prev: true },
    ];
    var k = -1;
    marcos.forEach(function (mc, j) {
      if (mc.d <= 0) k = j;
    });
    var pos = k < 0 ? 0 : k >= marcos.length - 1 ? marcos.length - 1 : k + (0 - marcos[k].d) / (marcos[k + 1].d - marcos[k].d);
    var nowX = (12.5 + 25 * pos).toFixed(2) + "%";
    var timeline =
      '<ol class="tl" id="cronograma" style="--now-x:' + nowX + '">' +
      marcos
        .map(function (mc, j) {
          var dt = addDays(mc.d);
          var cls = mc.d <= 0 ? " is-done" : j === k + 1 ? " is-next" : "";
          var note = j === 1 && !closed ? '<span class="tl__note">' + s.left + "</span>" : mc.prev ? '<span class="tl__note">previsão</span>' : "";
          return (
            '<li class="tl__item' + cls + '"><span class="tl__dot" aria-hidden="true"></span>' +
            '<time datetime="' + isoDate(dt) + '">' + fmtShort(dt) + '</time><span class="tl__label">' + mc.label + "</span>" + note + "</li>" +
            (j === k ? '<li class="tl__now"><span>Hoje</span></li>' : "")
          );
        })
        .join("") +
      "</ol>";

    /*
      Estrutura da página, vinda do benchmark de portais de desafios (Enel, HeroX, EIC, SBIR e outros):
      o problema, o que se recebe, quem pode (com checagem rápida), como participar, como avaliamos
      (pesos, nota mínima e devolutiva), o que acontece depois do envio, PI em linguagem simples,
      perguntas públicas e o retorno de projetos anteriores.
    */
    var secs = [
      ["desafio", "O desafio"],
      ["recebe", "O que você recebe"],
      ["participar", "Quem pode participar"],
      ["como", "Como participar"],
      ["avaliacao", "Como avaliamos"],
      ["depois", "Depois do envio"],
      ["pi", "Propriedade intelectual"],
      ["perguntas", "Perguntas e respostas"],
      ["resultados", "Resultados anteriores"],
    ];
    function sec(i, body) {
      var id = secs[i][0];
      return (
        '<section class="prose-section" id="' + id + '" aria-labelledby="' + id + '-t">' +
        '<h2 class="title-lg prose-title" id="' + id + '-t">' + secs[i][1] + "</h2>" +
        body + "</section>"
      );
    }
    function icon(name) {
      return '<i class="ph-light ph-' + name + '" aria-hidden="true"></i>';
    }
    var protoNote = function (text) {
      return '<p class="proto-note">' + icon("info") + text + "</p>";
    };

    /* Maturidade tecnológica (TRL) em número e em palavras */
    var petro = !!m.tecnologiaPetrobras;
    var trlA = c.trl ? c.trl[0] : 0;
    var trlB = c.trl ? c.trl[1] : 0;
    var trlShort = !c.trl ? "" : trlA === trlB ? "TRL " + trlA : "TRL " + trlA + " a " + trlB;
    var trlLong = !c.trl
      ? ""
      : trlA === trlB
        ? cap(CI.trl[trlA][0]) + " (TRL " + trlA + ")"
        : "De " + CI.trl[trlA][0] + " (TRL " + trlA + ") a " + CI.trl[trlB][0] + " (TRL " + trlB + ")";
    var rotuloValor = m.rotuloValor || "Valor";

    /* O desafio */
    var bodyDesafio =
      "<p>" + esc(c.contexto) + "</p>" +
      '<h3 class="prose-sub">O que buscamos</h3>' +
      '<ul class="wants">' +
      c.buscamos
        .map(function (b) {
          return '<li><span class="wants__icon" aria-hidden="true"><i class="ph-light ph-check"></i></span><span>' + esc(b) + "</span></li>";
        })
        .join("") +
      "</ul>" +
      '<ul class="notes">' +
      (c.trl
        ? "<li>" + icon("gauge") + "<p><strong>" + (petro ? "Maturidade da tecnologia" : "Maturidade esperada") + ":</strong> " + esc(lower(trlLong)) + ".</p></li>"
        : "") +
      (petro
        ? ""
        : "<li>" + icon("arrows-split") + "<p><strong>Vale solução de outro setor.</strong> Tecnologias já usadas em outras indústrias são bem-vindas, desde que atendam aos requisitos.</p></li>") +
      "</ul>";

    /* O que você recebe */
    var bodyRecebe =
      '<ul class="gains">' +
      m.recebe
        .map(function (g) {
          return '<li class="gain"><span class="gain__icon" aria-hidden="true"><i class="ph-light ph-' + g[0] + '"></i></span><h3>' + esc(g[1]) + "</h3><p>" + esc(g[2]) + "</p></li>";
        })
        .join("") +
      "</ul>" +
      protoNote("Valores e prazos ilustrativos do protótipo. Os oficiais ficam no edital.");

    /* Quem pode participar, com a checagem rápida (perguntas do módulo + maturidade pedida) */
    var checks = (m.checagem || []).slice();
    if (c.trl && !petro) {
      checks.push({ q: CI.trl[trlA][1] + " (TRL " + trlA + ")?", nao: m.cedo ? m.cedo[0] : "", alt: m.cedo ? m.cedo[1] : null });
    }
    var bodyParticipar =
      '<div class="callout"><span class="callout__icon" aria-hidden="true"><i class="ph-light ph-users-three"></i></span><div>' +
      '<p class="callout__title">' + esc(m.publico) + "</p>" +
      "<p>Os requisitos completos de elegibilidade e documentação estão no edital.</p></div></div>" +
      (checks.length
        ? '<form class="quick" data-check aria-labelledby="check-t" novalidate>' +
          '<div class="quick__head"><span class="quick__icon" aria-hidden="true"><i class="ph-light ph-list-checks"></i></span>' +
          '<div><h3 id="check-t">Confira em um minuto</h3><p>Responda e veja se esta chamada combina com você. Nada é enviado.</p></div></div>' +
          '<ul class="quick__list">' +
          checks
            .map(function (q, i) {
              return (
                '<li class="quick__item"><p class="quick__q" id="chk-' + i + '-q">' + esc(q.q) + "</p>" +
                '<div class="yn" role="radiogroup" aria-labelledby="chk-' + i + '-q">' +
                '<label class="yn__opt"><input type="radio" name="chk-' + i + '" value="sim"><span>Sim</span></label>' +
                '<label class="yn__opt"><input type="radio" name="chk-' + i + '" value="nao"><span>Não</span></label>' +
                "</div></li>"
              );
            })
            .join("") +
          "</ul>" +
          '<div class="quick__result" data-check-result role="status" aria-live="polite"></div>' +
          "</form>"
        : "");

    /* Como participar: passos, o que a proposta precisa ter e documentos */
    var proposta = m.proposta || CI.propostaPadrao;
    var bodyComo =
      '<ol class="join-steps">' +
      '<li class="join-step"><span class="join-step__icon" aria-hidden="true"><i class="ph-light ph-user-plus"></i></span>' +
      '<h3>Crie seu cadastro</h3><p>Um cadastro por empresa ou instituição vale para todos os módulos.</p>' +
      '<a class="text-link" href="entrar.html?aba=cadastro">Criar cadastro</a></li>' +
      '<li class="join-step"><span class="join-step__icon" aria-hidden="true"><i class="ph-light ph-note-pencil"></i></span>' +
      "<h3>Monte a proposta</h3><p>Use o modelo do desafio. O rascunho fica salvo e pode ser editado até o fim das inscrições.</p></li>" +
      '<li class="join-step"><span class="join-step__icon" aria-hidden="true"><i class="ph-light ph-paper-plane-tilt"></i></span>' +
      "<h3>Envie e acompanhe</h3><p>A confirmação chega por e-mail, e cada etapa aparece no seu painel.</p></li>" +
      "</ol>" +
      '<h3 class="prose-sub">O que a proposta precisa ter</h3>' +
      '<dl class="needs">' +
      proposta
        .map(function (p) {
          return "<div><dt>" + esc(p[0]) + "</dt><dd>" + esc(p[1]) + "</dd></div>";
        })
        .join("") +
      "</dl>" +
      '<h3 class="prose-sub" id="documentos">Documentos</h3>' +
      '<ul class="docs">' +
      [
        ["file-pdf", "Edital completo", "PDF"],
        ["file-text", "Anexo técnico do desafio", "PDF"],
        ["file-text", "Modelo de proposta", "DOCX"],
      ]
        .map(function (dc) {
          return (
            '<li class="doc" aria-disabled="true"><i class="ph-light ph-' + dc[0] + '" aria-hidden="true"></i>' +
            "<div><strong>" + dc[1] + "</strong><span>" + dc[2] + '</span></div><span class="doc__state">Disponível na versão final</span></li>'
          );
        })
        .join("") +
      "</ul>" +
      '<p class="doc-log">' + icon("clock-counter-clockwise") +
      "<span>Edital publicado em " + '<time datetime="' + isoDate(pub) + '">' + fmtLong(pub) + "</time>. " +
      (closed ? "Inscrições encerradas em " + fmtLong(prazo) + "." : "Nenhuma alteração até agora.") + "</span></p>";

    /* Como avaliamos: pesos, quem avalia, nota mínima e devolutiva */
    var bodyAvaliacao =
      "<p>Cada proposta recebe uma nota de 0 a 10 em quatro critérios. A nota final é a média ponderada pelos pesos.</p>" +
      '<div class="criteria">' +
      CI.criterios
        .map(function (cr) {
          return (
            '<div class="criterion"><div class="criterion__top"><i class="ph-light ph-' + cr.icone + '" aria-hidden="true"></i>' +
            '<span class="criterion__w"><strong>' + cr.peso + "%</strong> da nota</span></div>" +
            "<h3>" + esc(cr.titulo) + "</h3><p>" + esc(cr.texto) + "</p>" +
            '<span class="wbar" aria-hidden="true"><span style="width:' + cr.peso + '%"></span></span></div>'
          );
        })
        .join("") +
      "</div>" +
      '<ul class="rules">' +
      "<li>" + icon("users-three") + "<div><h3>Quem avalia</h3><p>" + esc(m.avaliadores) + "</p></div></li>" +
      "<li>" + icon("gauge") + "<div><h3>Nota mínima</h3><p>Média " + CI.notas.minima + " de 10 para seguir, sem nota zero em nenhum critério.</p></div></li>" +
      "<li>" + icon("chat-centered-text") + "<div><h3>Devolutiva para todos</h3><p>Toda proposta recebe a nota por critério e um comentário, selecionada ou não.</p></div></li>" +
      "</ul>" +
      protoNote("Pesos e notas ilustrativos do protótipo. Os oficiais ficam no edital.");

    /* Depois do envio: linha do tempo, caminho depois da seleção e o que acontece se não for selecionada */
    var bodyDepois =
      "<p>Datas previstas para esta chamada. A linha mostra onde ela está hoje.</p>" +
      timeline +
      '<h3 class="prose-sub">Se a proposta for selecionada</h3>' +
      '<ol class="path">' +
      m.caminho
        .map(function (st) {
          var when = st[2].replace("{duracao}", lower(c.duracao));
          return (
            '<li class="path__step"><span class="path__icon" aria-hidden="true"><i class="ph-light ph-' + st[0] + '"></i></span>' +
            "<div><h4>" + esc(st[1]) + "</h4>" +
            (when ? '<span class="path__when">' + esc(cap(when)) + "</span>" : "") +
            "<p>" + esc(st[3]) + "</p></div></li>"
          );
        })
        .join("") +
      "</ol>" +
      '<p class="fact">' + icon("chart-line-up") + "<span>" +
      (m.fato
        ? esc(m.fato.texto) + ' <a class="text-link" href="' + m.fato.url + '" target="_blank" rel="noopener">Fonte: ' + esc(m.fato.fonte) + "</a>"
        : 'Veja o que aconteceu com projetos parecidos em <a class="text-link" href="#resultados">Resultados anteriores</a>.') +
      "</span></p>" +
      '<h3 class="prose-sub">Se não for selecionada</h3>' +
      '<ul class="plain-list">' +
      "<li>Você recebe a devolutiva com a nota de cada critério.</li>" +
      "<li>A proposta fica no seu painel e pode ser adaptada para as próximas chamadas.</li>" +
      "<li>Propostas com média " + CI.notas.qualificada + " ou mais entram no banco de soluções qualificadas, consultado por outras áreas da Petrobras.</li>" +
      "</ul>";

    /* Propriedade intelectual em linguagem simples */
    var bodyPi =
      "<p>Resumo em linguagem simples. Em caso de dúvida, vale o que está no edital e no contrato.</p>" +
      '<ul class="ip">' +
      m.pi
        .map(function (r) {
          return '<li><span class="ip__icon" aria-hidden="true"><i class="ph-light ph-' + r[0] + '"></i></span><div><h3>' + esc(r[1]) + "</h3><p>" + esc(r[2]) + "</p></div></li>";
        })
        .join("") +
      "</ul>";

    /* Perguntas e respostas públicas: todos veem a mesma informação */
    var perguntasAbertas = !closed && c.prazoDias >= 7;
    var qa = m.perguntas.concat([
      [
        "Até quando posso enviar perguntas?",
        perguntasAbertas
          ? "Até " + fmtLong(addDays(c.prazoDias - 7)) + ". As respostas são publicadas aqui em até 3 dias úteis."
          : closed
            ? "O prazo de perguntas terminou junto com as inscrições."
            : "O prazo de perguntas terminou uma semana antes do fim das inscrições. As respostas publicadas continuam valendo.",
      ],
    ]);
    var bodyPerguntas =
      "<p>Respostas públicas: todos os participantes veem a mesma informação.</p>" +
      '<div class="qa">' +
      qa
        .map(function (x) {
          return '<details><summary><span>' + esc(x[0]) + '</span><i class="ph-light ph-caret-down" aria-hidden="true"></i></summary><div class="qa__body"><p>' + esc(x[1]) + "</p></div></details>";
        })
        .join("") +
      "</div>" +
      '<div class="qa__actions">' +
      '<button class="btn btn--secondary btn--sm" type="button" data-ask>' + icon("chats-circle") + '<span class="btn__label">Perguntar ao assistente</span></button>' +
      (perguntasAbertas
        ? '<a class="text-link" href="mailto:canal.startups@petrobras.com.br?subject=' + encodeURIComponent("Pergunta sobre o desafio: " + c.titulo) + '">Enviar pergunta à equipe</a>'
        : "") +
      "</div>";

    /* Cartão de prazo: quando sai o resultado (aberto) ou em que etapa a chamada está (encerrado) */
    var since = -c.prazoDias;
    var etapaAtual = since <= 30 ? "avaliação das propostas" : since <= 75 ? "resultado e contratação" : "projetos em andamento";
    var resultadoPrev = addDays(c.prazoDias + 30);

    host.innerHTML =
      '<header class="dhero dhero--' + s.key + '">' +
      '<img class="dhero__photo" src="assets/media/desafios/' + c.id + '.webp" alt="" width="1200" height="800" style="object-position:' + (c.foco == null ? 50 : c.foco) + '% 50%">' +
      '<div class="dhero__scrim" aria-hidden="true"></div>' +
      '<svg class="dhero__lines" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">' +
      '<path class="hero__line hero__line--brand" d="M1650 101L1220 931"/>' +
      '<path class="hero__line hero__line--light" d="M1641 230L1465.4 606.6Q1440 661 1383.1 679.9L626.7 931"/></svg>' +
      '<div class="container dhero__body"><div class="dhero__content">' +
      '<nav aria-label="Trilha de navegação"><ol class="crumbs">' +
      '<li><a href="index.html">Início</a></li><li aria-hidden="true"><i class="ph-light ph-caret-right"></i></li>' +
      '<li><a href="desafios.html">Desafios</a></li><li aria-hidden="true"><i class="ph-light ph-caret-right"></i></li>' +
      '<li><a href="desafios.html?modulo=' + c.modulo + '">' + esc(m.nome) + "</a></li></ol></nav>" +
      '<div class="dhero__top"><span class="dhero__module"><span class="dhero__icon"><i class="ph-light ph-' + m.icone + '" aria-hidden="true"></i></span>' + esc(m.nome) + "</span>" +
      '<span class="status status--' + s.key + '">' + s.label + "</span></div>" +
      '<h1 class="dhero__title">' + esc(c.titulo) + "</h1>" +
      '<p class="dhero__lead">' + esc(c.resumo) + "</p>" +
      '<dl class="dhero__facts">' +
      (c.valor ? "<div><dt>" + rotuloValor + "</dt><dd>" + esc(c.valor) + "</dd></div>" : "") +
      (c.duracao ? "<div><dt>Duração</dt><dd>" + esc(c.duracao) + "</dd></div>" : "") +
      (c.trl ? '<div><dt>Maturidade</dt><dd><abbr title="' + esc(trlLong) + '">' + trlShort + "</abbr></dd></div>" : "") +
      "<div><dt>Área</dt><dd>" + esc(c.area) + "</dd></div>" +
      "</dl>" +
      "</div></div></header>" +
      '<div class="container"><div class="detail-grid">' +
      '<article class="prose">' +
      sec(0, bodyDesafio) +
      sec(1, bodyRecebe) +
      sec(2, bodyParticipar) +
      sec(3, bodyComo) +
      sec(4, bodyAvaliacao) +
      sec(5, bodyDepois) +
      sec(6, bodyPi) +
      sec(7, bodyPerguntas) +
      sec(8, pastHTML(c)) +
      csatHTML(c, closed) +
      "</article>" +
      '<aside class="aside aside--' + s.key + '" aria-label="Prazo e inscrição" style="--p:' + progress(c) + '"><div class="shell"><div class="core" data-panel>' +
      (closed
        ? '<div class="aside__count"><span class="small">Inscrições encerradas em</span><time class="aside__date" datetime="' + isoDate(prazo) + '">' + fmtLong(prazo) + "</time>" +
          '<p class="aside__line">Etapa atual: <strong>' + etapaAtual + "</strong></p></div>"
        : '<div class="aside__count">' +
          '<p class="countdown countdown--xl"><span class="countdown__num">' + cd.num + '</span><span class="countdown__unit">' + cd.long + "</span></p>" +
          '<span class="meter meter--xl' + (s.key === "prazo" ? " meter--warn" : "") + '" aria-hidden="true"><span class="meter__bar"></span></span>' +
          '<p class="aside__line">Propostas até <time datetime="' + isoDate(prazo) + '">' + fmtLong(prazo) + "</time></p>" +
          '<p class="aside__line aside__line--next">Resultado previsto em <time datetime="' + isoDate(resultadoPrev) + '">' + fmtShort(resultadoPrev) + "</time></p>" +
          "</div>") +
      '<div class="aside__actions">' + cta +
      '<div class="aside__secondary">' +
      '<button class="btn btn--secondary btn--sm" type="button" data-save aria-pressed="false"><i class="ph-light ph-bookmark-simple" aria-hidden="true"></i><span class="btn__label">Salvar</span></button>' +
      '<button class="btn btn--secondary btn--sm" type="button" data-copy><i class="ph-light ph-link-simple" aria-hidden="true"></i><span class="btn__label">Copiar link</span></button>' +
      "</div></div>" +
      '<nav class="toc" aria-label="Nesta página"><p class="toc__title">Nesta página</p><ol>' +
      secs
        .map(function (sc, i) {
          return '<li><a href="#' + sc[0] + '">' + sc[1] + "</a></li>";
        })
        .join("") +
      "</ol></nav>" +
      "</div></div></aside>" +
      "</div></div>" +
      (related.length ? relatedShowcaseHTML(related) : "") +
      (closed
        ? ""
        : '<div class="mobile-bar" data-mobile-bar inert>' +
          '<div class="mobile-bar__info"><strong>' + s.left + "</strong><span>Propostas até " + fmtShort(prazo) + "</span></div>" +
          '<a class="btn btn--primary btn--sm" href="' + nextUrl + '">Enviar proposta</a></div>');

    /* Resultados anteriores (carrossel e visão do impacto) e a avaliação CSAT no fim */
    initPast(host);
    initCsat(host, c, closed);

    /* Checagem rápida: o resultado muda a cada resposta, sem enviar nada */
    var chk = $("[data-check]", host);
    if (chk) {
      var chkOut = $("[data-check-result]", chk);
      var paintCheck = function () {
        var answered = 0;
        var fails = [];
        checks.forEach(function (q, i) {
          var v = chk.querySelector('input[name="chk-' + i + '"]:checked');
          if (!v) return;
          answered++;
          if (v.value === "nao") fails.push(q);
        });
        chkOut.className = "quick__result";
        if (fails.length) {
          chkOut.classList.add("is-warn");
          chkOut.innerHTML =
            '<p class="quick__verdict">' + icon("warning-circle") + "Esta chamada pode não ser para você agora.</p>" +
            '<ul class="quick__tips">' +
            fails
              .map(function (q) {
                var more = q.alt
                  ? ' <a class="text-link" href="desafios.html?modulo=' + q.alt + '">Ver chamadas de ' + esc(CI.modulos[q.alt].nome) + "</a>"
                  : q.url
                    ? ' <a class="text-link" href="' + q.url + '" target="_blank" rel="noopener">' + esc(q.rotulo) + "</a>"
                    : "";
                return "<li>" + esc(q.nao) + more + "</li>";
              })
              .join("") +
            "</ul>";
        } else if (answered === checks.length) {
          chkOut.classList.add("is-ok");
          chkOut.innerHTML = '<p class="quick__verdict">' + icon("check-circle") + "Tudo certo com os requisitos básicos.</p><p>Confira os detalhes no edital antes de enviar.</p>";
        } else {
          var left = checks.length - answered;
          chkOut.innerHTML = "<p>" + (answered ? (left > 1 ? "Faltam " + left + " respostas." : "Falta 1 resposta.") : "Responda às perguntas para ver o resultado.") + "</p>";
        }
      };
      chk.addEventListener("change", paintCheck);
      chk.addEventListener("submit", function (e) {
        e.preventDefault();
      });
      paintCheck();
    }

    /* Perguntar ao assistente (o widget de dúvidas expõe CI.perguntar) */
    var askBtn = $("[data-ask]", host);
    if (askBtn) {
      askBtn.addEventListener("click", function () {
        if (CI.perguntar) CI.perguntar();
        else location.href = "mailto:canal.startups@petrobras.com.br";
      });
    }

    revealCards(host);

    /* Salvar no navegador */
    var save = $("[data-save]", host);
    function paintSave() {
      var on = getSaved().indexOf(c.id) !== -1;
      save.setAttribute("aria-pressed", String(on));
      $(".btn__label", save).textContent = on ? "Salvo" : "Salvar";
    }
    paintSave();
    save.addEventListener("click", function () {
      var list = getSaved();
      var i = list.indexOf(c.id);
      if (i === -1) list.push(c.id);
      else list.splice(i, 1);
      store.set("ci-salvos", JSON.stringify(list));
      paintSave();
      toast(i === -1 ? "Desafio salvo neste navegador." : "Desafio removido dos salvos.", i === -1 ? "bookmark-simple" : "x");
    });

    /* Copiar link */
    var copy = $("[data-copy]", host);
    copy.addEventListener("click", function () {
      var url = location.href;
      var done = function () {
        $(".btn__label", copy).textContent = "Copiado";
        toast("Link copiado.", "link-simple");
        setTimeout(function () {
          $(".btn__label", copy).textContent = "Copiar link";
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () {
          toast("Não foi possível copiar. Use o endereço da barra do navegador.", "warning-circle");
        });
      } else {
        toast("Não foi possível copiar. Use o endereço da barra do navegador.", "warning-circle");
      }
    });

    /* Barra fixa no mobile quando o painel sai da tela */
    var bar = $("[data-mobile-bar]");
    var panel = $("[data-panel]", host);
    if (bar && panel && "IntersectionObserver" in window) {
      doc.body.classList.add("has-mobile-bar");
      new IntersectionObserver(function (entries) {
        var e = entries[0];
        var show = !e.isIntersecting && e.boundingClientRect.top < 0;
        bar.classList.toggle("is-visible", show);
        bar.inert = !show;
        doc.body.classList.toggle("mobile-bar-on", show);
      }).observe(panel);
    }

    /* Índice "Nesta página": marca a seção que está no centro da tela */
    var links = $$(".toc a", host);
    var sections = links.map(function (a) {
      return $(a.getAttribute("href"), host);
    });
    if (links.length && "IntersectionObserver" in window) {
      var spy = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            var i = sections.indexOf(e.target);
            links.forEach(function (a, j) {
              if (i === j) a.setAttribute("aria-current", "true");
              else a.removeAttribute("aria-current");
            });
          });
        },
        { rootMargin: "-35% 0px -60% 0px" }
      );
      sections.forEach(function (sct) {
        if (sct) spy.observe(sct);
      });
    }
  }

  /* ---------- Entrar / criar cadastro ---------- */
  function cnpjChars(v) {
    return v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14);
  }
  function maskCNPJ(v) {
    var s = cnpjChars(v);
    var out = s.slice(0, 2);
    if (s.length > 2) out += "." + s.slice(2, 5);
    if (s.length > 5) out += "." + s.slice(5, 8);
    if (s.length > 8) out += "/" + s.slice(8, 12);
    if (s.length > 12) out += "-" + s.slice(12, 14);
    return out;
  }
  /* Aceita o CNPJ numérico e o alfanumérico (em vigor desde julho de 2026) */
  function validCNPJ(v) {
    var s = cnpjChars(v);
    if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(s) || /^(.)\1{13}$/.test(s)) return false;
    function dv(n) {
      var w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      var sum = 0;
      for (var i = 0; i < n; i++) sum += (s.charCodeAt(i) - 48) * w[i];
      var r = sum % 11;
      return r < 2 ? 0 : 11 - r;
    }
    return dv(12) === +s[12] && dv(13) === +s[13];
  }
  CI._validCNPJ = validCNPJ;

  function initAuth() {
    var host = $("[data-auth]");
    if (!host) return;
    var params = new URLSearchParams(location.search);
    var next = params.get("next") || "";
    var safeNext = /^[a-z0-9-]+\.html(\?[\w=&%.-]*)?$/i.test(next) ? next : "desafios.html";
    var forProposal = params.get("acao") === "proposta";

    var note = $("[data-auth-note]");
    if (note && forProposal) note.hidden = false;

    var panels = { entrar: $("#painel-entrar"), cadastro: $("#painel-cadastro") };
    var seg = createSeg($('[data-seg="auth"]'), {
      onChange: function (v) {
        Object.keys(panels).forEach(function (k) {
          panels[k].hidden = k !== v;
        });
        var first = $("input, select", panels[v]);
        if (first) first.focus();
      },
    });
    var startTab = params.get("aba") === "cadastro" ? "cadastro" : "entrar";
    seg.setValue(startTab, false);
    Object.keys(panels).forEach(function (k) {
      panels[k].hidden = k !== startTab;
    });

    /* Mostrar/ocultar senha */
    $$("[data-toggle-password]").forEach(function (b) {
      b.addEventListener("click", function () {
        var input = $("#" + b.getAttribute("aria-controls"));
        var show = input.type === "password";
        input.type = show ? "text" : "password";
        b.setAttribute("aria-pressed", String(show));
        b.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
        $("i", b).className = "ph-light " + (show ? "ph-eye-slash" : "ph-eye");
      });
    });

    /* Máscara de CNPJ */
    var cnpj = $("#c-cnpj");
    if (cnpj) {
      cnpj.addEventListener("input", function () {
        cnpj.value = maskCNPJ(cnpj.value);
      });
    }

    var rules = {
      "l-email": emailError,
      "l-senha": function (v) {
        return v ? "" : "Informe sua senha.";
      },
      "c-tipo": function (v) {
        return v ? "" : "Escolha o tipo de organização.";
      },
      "c-org": function (v) {
        return v.trim() ? "" : "Informe o nome da organização.";
      },
      "c-cnpj": function (v) {
        if (!v.trim()) return "Informe o CNPJ.";
        return validCNPJ(v) ? "" : "CNPJ inválido. Confira os 14 caracteres.";
      },
      "c-nome": function (v) {
        return v.trim().length >= 3 ? "" : "Informe seu nome completo.";
      },
      "c-email": emailError,
      "c-senha": function (v) {
        if (v.length < 8) return "Use pelo menos 8 caracteres.";
        if (!/[A-Za-z]/.test(v) || !/[0-9]/.test(v)) return "Combine letras e números.";
        return "";
      },
    };

    function check(input) {
      var rule = rules[input.id];
      var msg = "";
      if (input.type === "checkbox") msg = input.checked ? "" : "Aceite os termos para continuar.";
      else if (rule) msg = rule(input.value);
      setFieldError(input, msg);
      return msg;
    }

    $$("form[data-auth-form]", host).forEach(function (form) {
      var inputs = $$("input, select", form).filter(function (i) {
        return rules[i.id] || i.type === "checkbox";
      });
      inputs.forEach(function (i) {
        i.addEventListener("blur", function () {
          if (i.value) check(i);
        });
        i.addEventListener(i.type === "checkbox" || i.tagName === "SELECT" ? "change" : "input", function () {
          if (i.getAttribute("aria-invalid") === "true") check(i);
        });
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var firstBad = null;
        inputs.forEach(function (i) {
          if (check(i) && !firstBad) firstBad = i;
        });
        if (firstBad) {
          firstBad.focus();
          return;
        }
        var btn = $('[type="submit"]', form);
        setBusy(btn, form.dataset.authForm === "entrar" ? "Entrando…" : "Criando cadastro…");
        setTimeout(function () {
          setBusy(btn, false);
          var ok = $("[data-auth-success]", form.parentNode);
          var emailField = $('input[type="email"]', form);
          $("[data-auth-email]", ok).textContent = emailField ? emailField.value.trim() : "";
          var msgEl = $("[data-auth-next]", ok);
          if (msgEl) {
            msgEl.textContent = forProposal
              ? "Na versão final, o formulário de proposta abriria agora."
              : "Na versão final, você seguiria para a sua área no portal.";
          }
          var go = $("[data-auth-go]", ok);
          if (go) go.href = safeNext;
          form.hidden = true;
          ok.hidden = false;
          ok.focus();
        }, 800);
      });
    });
  }

  /* Utilitários usados pelo assistente de dúvidas (assistente.js) */
  CI.util = {
    esc: esc,
    norm: norm,
    status: status,
    countdown: countdown,
    addDays: addDays,
    fmtShort: fmtShort,
    fmtLong: fmtLong,
    proposalHref: proposalHref,
    matches: matches,
    byDeadline: byDeadline,
    relatedCases: relatedCases,
    sortedCases: sortedCases,
    caseById: caseById,
    reduceMotion: reduceMotion,
  };

  /* ---------- Início ---------- */
  function init() {
    initCapa();
    initCases();
    initNav();
    initFontSize();
    initSeaWaves();
    initMarquee();
    initReveal();
    initBgVideos();
    initHome();
    initSteps();
    initFaq();
    initNewsletter();
    initListing();
    initDetail();
    initAuth();
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init);
  else init();
})();
