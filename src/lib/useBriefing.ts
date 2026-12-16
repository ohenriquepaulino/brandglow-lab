import { useCallback, useEffect, useRef, useState } from "react";
import type { Dados, Respostas, Valor } from "./briefing";

// Estado do briefing com salvamento automático. Cada mudança vai para uma fila
// (também no localStorage) e sobe sozinha; se a internet cair, sobe depois.

type Fila = { respostas: Respostas; dados: Dados };
const vazia = (): Fila => ({ respostas: {}, dados: {} });
const temAlgo = (f: Fila) => Object.keys(f.respostas).length + Object.keys(f.dados).length > 0;

export type Salvamento = "salvo" | "salvando" | "sem_conexao";

class ErroApi extends Error {
  constructor(
    mensagem: string,
    public status: number,
  ) {
    super(mensagem);
  }
}

async function chamar<T>(body: Record<string, unknown>, keepalive = false): Promise<T> {
  const res = await fetch("/api/public/briefing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive,
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ErroApi(json.error ?? "Erro", res.status);
  return json;
}

export function useBriefing(slug: string) {
  const CHAVE = `lbc_briefing_${slug}`;
  const [estado, setEstado] = useState<"carregando" | "pronto" | "nao_existe" | "erro">(
    "carregando",
  );
  const [dados, setDados] = useState<Dados>({});
  const [respostas, setRespostas] = useState<Respostas>({});
  const [enviadoEm, setEnviadoEm] = useState<string | null>(null);
  const [salvamento, setSalvamento] = useState<Salvamento>("salvo");

  const atual = useRef<Fila>(vazia()); // tudo que está na tela
  const fila = useRef<Fila>(vazia()); // o que ainda não subiu
  const subindo = useRef<Promise<boolean> | null>(null);
  const relogio = useRef<number | undefined>(undefined);

  const guardar = useCallback(() => {
    try {
      if (temAlgo(fila.current)) localStorage.setItem(CHAVE, JSON.stringify(fila.current));
      else localStorage.removeItem(CHAVE);
    } catch {
      // sem localStorage: segue só com o servidor
    }
  }, [CHAVE]);

  /** Sobe o que falta. true = está tudo no servidor. */
  const subir = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(relogio.current);
    if (subindo.current) await subindo.current;
    if (!temAlgo(fila.current)) return true;
    const lote = fila.current;
    fila.current = vazia();
    setSalvamento("salvando");
    const tarefa = (async () => {
      try {
        await chamar({ action: "salvar", slug, ...lote });
        guardar();
        setSalvamento(temAlgo(fila.current) ? "salvando" : "salvo");
        return true;
      } catch (e) {
        // Devolve o lote para a fila; o que mudou nesse meio-tempo vale mais.
        fila.current = {
          respostas: { ...lote.respostas, ...fila.current.respostas },
          dados: { ...lote.dados, ...fila.current.dados },
        };
        guardar();
        if (e instanceof ErroApi && e.status === 409) {
          // Enviado em outra aba: recarrega para mostrar a tela final.
          fila.current = vazia();
          guardar();
          window.location.reload();
          return false;
        }
        setSalvamento("sem_conexao");
        relogio.current = window.setTimeout(() => void subir(), 8000);
        return false;
      }
    })();
    subindo.current = tarefa;
    const ok = await tarefa;
    if (subindo.current === tarefa) subindo.current = null;
    return ok;
  }, [slug, guardar]);

  const agendar = useCallback(() => {
    guardar();
    setSalvamento((s) => (s === "sem_conexao" ? s : "salvando"));
    window.clearTimeout(relogio.current);
    relogio.current = window.setTimeout(() => void subir(), 1200);
  }, [guardar, subir]);

  const mudar = useCallback(
    (chave: string, v: Valor | ((a: Respostas) => Valor)) => {
      const valor = typeof v === "function" ? v(atual.current.respostas) : v;
      atual.current.respostas = { ...atual.current.respostas, [chave]: valor };
      fila.current.respostas = { ...fila.current.respostas, [chave]: valor };
      setRespostas(atual.current.respostas);
      agendar();
    },
    [agendar],
  );

  const mudarDado = useCallback(
    (chave: keyof Dados, valor: string) => {
      atual.current.dados = { ...atual.current.dados, [chave]: valor };
      fila.current.dados = { ...fila.current.dados, [chave]: valor };
      setDados(atual.current.dados);
      agendar();
    },
    [agendar],
  );

  useEffect(() => {
    let vivo = true;
    chamar<{ dados: Dados; respostas: Respostas; enviado_em: string | null }>({
      action: "abrir",
      slug,
    })
      .then((b) => {
        if (!vivo) return;
        let pendente = vazia();
        try {
          pendente = { ...vazia(), ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") };
        } catch {
          // fila ilegível: fica com o servidor
        }
        if (b.enviado_em) pendente = vazia();
        fila.current = pendente;
        atual.current = {
          dados: { ...b.dados, ...pendente.dados },
          respostas: { ...b.respostas, ...pendente.respostas },
        };
        setDados(atual.current.dados);
        setRespostas(atual.current.respostas);
        setEnviadoEm(b.enviado_em);
        setEstado("pronto");
        guardar();
        if (temAlgo(pendente)) void subir();
      })
      .catch((e) => {
        if (vivo)
          setEstado(e instanceof ErroApi && [400, 404].includes(e.status) ? "nao_existe" : "erro");
      });

    // Fechou a aba ou trocou de app: manda o que falta na hora.
    const sair = () => {
      if (document.visibilityState === "hidden" && temAlgo(fila.current) && !subindo.current) {
        void chamar({ action: "salvar", slug, ...fila.current }, true).catch(() => {});
      }
    };
    const voltou = () => void subir();
    document.addEventListener("visibilitychange", sair);
    window.addEventListener("online", voltou);
    return () => {
      vivo = false;
      window.clearTimeout(relogio.current);
      document.removeEventListener("visibilitychange", sair);
      window.removeEventListener("online", voltou);
    };
  }, [slug, CHAVE, guardar, subir]);

  const enviar = useCallback(async () => {
    if (!(await subir()) || temAlgo(fila.current)) {
      throw new Error(
        "Não consegui salvar as últimas respostas. Confira a internet e tente de novo.",
      );
    }
    try {
      const { enviado_em } = await chamar<{ enviado_em: string }>({ action: "enviar", slug });
      setEnviadoEm(enviado_em);
    } catch {
      throw new Error("Não consegui enviar agora. Suas respostas estão salvas. Tente de novo.");
    }
  }, [slug, subir]);

  return { estado, dados, respostas, enviadoEm, salvamento, mudar, mudarDado, enviar };
}
