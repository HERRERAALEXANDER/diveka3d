const ESPERAS = [150, 500];
const LIMITE = 4000;

/**
 * Una lectura que falla por un corte de red se repite hasta dos veces antes de mostrar un error.
 * Solo lecturas: repetir un guardado podría duplicarlo.
 */
export async function fetchConReintento(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const metodo = (init?.method ?? "GET").toUpperCase();
  if (metodo !== "GET" && metodo !== "HEAD") return fetch(input, init);
  for (let i = 0; ; i++) {
    try {
      const limite = AbortSignal.timeout(LIMITE);
      return await fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limite]) : limite });
    } catch (e) {
      if (i >= ESPERAS.length || init?.signal?.aborted) throw e;
      await new Promise((r) => setTimeout(r, ESPERAS[i]));
    }
  }
}
