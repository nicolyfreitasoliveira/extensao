// Lógica de autenticação compartilhada por todas as páginas. Senhas são enviadas
// diretamente ao Supabase Auth e nunca são gravadas pela aplicação no navegador.
(function initializeAuthentication() {
  const protectedPages = new Set(['dashboard.html', 'cadastro.html', 'buscar.html']);
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const isProtectedPage = protectedPages.has(currentPage);

  function showAuthMessage(message) {
    const messageElement = document.getElementById('auth-message');

    if (messageElement) {
      messageElement.textContent = message;
      messageElement.hidden = false;
      return;
    }

    if (typeof window.reportSupabaseConnectionError === 'function') {
      window.reportSupabaseConnectionError(new Error(message));
    }
  }

  function redirectToLogin() {
    window.location.replace('index.html');
  }

  async function getSession() {
    if (!window.supabaseClient) {
      showAuthMessage('Não foi possível iniciar a autenticação. Verifique a configuração do Supabase.');
      return null;
    }

    const { data, error } = await window.supabaseClient.auth.getSession();

    if (error) {
      console.error('Não foi possível verificar a sessão:', error);
      showAuthMessage('Não foi possível verificar sua sessão. Tente novamente.');
      return null;
    }

    return data.session;
  }

  async function protectPage() {
    const session = await getSession();

    if (isProtectedPage && !session) {
      redirectToLogin();
      return false;
    }

    if (currentPage === 'index.html' && session) {
      window.location.replace('dashboard.html');
      return false;
    }

    return true;
  }

  function configureLogin() {
    const form = document.querySelector('[data-login-form]');
    if (!form) return;

    form.addEventListener('submit', async function handleLogin(event) {
      event.preventDefault();

      const email = form.elements.email.value.trim();
      const password = form.elements.senha.value;
      const submitButton = form.querySelector('button[type="submit"]');

      if (submitButton) submitButton.disabled = true;

      try {
        const { error } = await window.supabaseClient.auth.signInWithPassword({ email, password });

        if (error) {
          // A mensagem genérica não revela se o e-mail existe no sistema.
          if (error.status && error.status >= 400 && error.status < 500) {
            showAuthMessage('E-mail ou senha inválidos.');
          } else {
            showAuthMessage('Não foi possível conectar ao Supabase. Tente novamente.');
          }
          return;
        }

        window.location.replace('dashboard.html');
      } catch (error) {
        console.error('Falha ao realizar login:', error);
        showAuthMessage('Não foi possível conectar ao Supabase. Tente novamente.');
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  function configureLogout() {
    const logoutLink = document.querySelector('[data-logout]');
    if (!logoutLink) return;

    logoutLink.addEventListener('click', async function handleLogout(event) {
      event.preventDefault();

      const { error } = await window.supabaseClient.auth.signOut({ scope: 'local' });

      if (error) {
        console.error('Falha ao sair:', error);
        showAuthMessage('Não foi possível encerrar a sessão. Tente novamente.');
        return;
      }

      redirectToLogin();
    });
  }

  async function start() {
    const canContinue = await protectPage();
    if (!canContinue) return;

    configureLogin();
    configureLogout();
  }

  start();
}());
