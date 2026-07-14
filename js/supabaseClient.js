/* global supabase, SUPABASE_CONFIG */

// Este arquivo contém apenas a inicialização e a verificação de conexão.
// A lógica dos formulários será adicionada separadamente.
(function initializeSupabase() {
  function showConnectionError(message) {
    let alert = document.getElementById('supabase-connection-error');

    if (!alert) {
      alert = document.createElement('div');
      alert.id = 'supabase-connection-error';
      alert.setAttribute('role', 'alert');
      alert.style.cssText = [
        'position:fixed',
        'right:16px',
        'bottom:16px',
        'z-index:9999',
        'max-width:320px',
        'padding:12px',
        'border:1px solid #8a633f',
        'background:#fff4d6',
        'color:#6b4f3a',
        'font:14px Arial, sans-serif',
        'box-shadow:0 4px 12px #6B4F3A33'
      ].join(';');
      document.body.append(alert);
    }

    alert.textContent = message;
  }

  // A função fica disponível para as futuras operações de formulário tratarem
  // erros de rede com a mesma mensagem visível para a pessoa usuária.
  window.reportSupabaseConnectionError = function reportSupabaseConnectionError(error) {
    console.error('Falha na conexão com o Supabase:', error);
    showConnectionError('Não foi possível conectar ao Supabase. Verifique sua conexão e tente novamente.');
  };

  const config = window.SUPABASE_CONFIG;
  const hasValidConfig = config
    && typeof config.url === 'string'
    && typeof config.anonKey === 'string'
    && config.url.startsWith('https://')
    && !config.url.includes('SEU-PROJETO')
    && !config.anonKey.includes('SUA_CHAVE_PUBLICA');

  if (!hasValidConfig) {
    showConnectionError('A configuração do Supabase não foi encontrada. Consulte o README antes de continuar.');
    return;
  }

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    showConnectionError('Não foi possível carregar o cliente do Supabase. Atualize a página e tente novamente.');
    return;
  }

  try {
    // Uma única instância compartilhada será reutilizada quando a lógica dos
    // formulários for implementada. A chave usada aqui é sempre pública.
    window.supabaseClient = window.supabase.createClient(config.url, config.anonKey);
  } catch (error) {
    window.reportSupabaseConnectionError(error);
    return;
  }

  // O endpoint público de configurações confirma que URL, chave e rede estão
  // acessíveis sem consultar tabelas protegidas por RLS.
  fetch(`${config.url.replace(/\/$/, '')}/auth/v1/settings`, {
    headers: { apikey: config.anonKey }
  })
    .then(function handleConnection(response) {
      if (!response.ok) {
        throw new Error(`Supabase respondeu com status ${response.status}`);
      }
    })
    .catch(window.reportSupabaseConnectionError);
}());
