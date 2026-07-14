// Cadastro de famílias. Esta página já é protegida por auth.js; ainda assim,
// o usuário é obtido novamente antes da inserção para registrar a autoria.
(function initializeFamilyRegistration() {
  const form = document.getElementById('cadastro-familia-form');
  const messageElement = document.getElementById('cadastro-message');
  let isSubmitting = false;

  if (!form || !messageElement) return;

  function showMessage(message, isError) {
    messageElement.textContent = message;
    messageElement.hidden = false;
    messageElement.style.color = isError ? '#A85F25' : '#6B4F3A';
  }

  function getDependents(value) {
    const normalizedValue = value.trim();

    // Campo vazio representa o padrão zero definido no banco.
    if (normalizedValue === '') return 0;
    if (!/^\d+$/.test(normalizedValue)) return null;

    const dependents = Number(normalizedValue);
    return Number.isSafeInteger(dependents) && dependents >= 0 ? dependents : null;
  }

  form.addEventListener('submit', async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const responsavel = form.elements.responsavel.value.trim();
    const cpf = form.elements.cpf.value.replace(/[.-]/g, '');
    const endereco = form.elements.endereco.value.trim();
    const numero = form.elements.numero.value.trim();
    const dependents = getDependents(form.elements.dependentes.value);

    if (!responsavel || !cpf || !endereco || !numero) {
      showMessage('Preencha os campos obrigatórios para continuar.', true);
      return;
    }

    if (!/^\d{11}$/.test(cpf)) {
      showMessage('Informe um CPF com 11 dígitos.', true);
      return;
    }

    if (dependents === null) {
      showMessage('A quantidade de dependentes deve ser um número inteiro igual ou maior que zero.', true);
      return;
    }

    if (!window.supabaseClient) {
      showMessage('Não foi possível conectar ao Supabase. Tente novamente.', true);
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    isSubmitting = true;
    if (submitButton) submitButton.disabled = true;

    try {
      const { data: userData, error: userError } = await window.supabaseClient.auth.getUser();
      if (userError || !userData.user) {
        showMessage('Sua sessão expirou. Entre novamente para cadastrar uma família.', true);
        return;
      }

      const { error } = await window.supabaseClient
        .from('familias')
        .insert({
          responsavel,
          cpf,
          endereco,
          numero,
          quantidade_dependentes: dependents,
          criado_por: userData.user.id
        });

      if (error) {
        if (error.code === '23505') {
          showMessage('Este CPF já está cadastrado.', true);
        } else {
          console.error('Falha ao cadastrar família:', error);
          showMessage('Não foi possível cadastrar a família. Tente novamente.', true);
        }
        return;
      }

      form.reset();
      showMessage('Família cadastrada com sucesso.', false);
    } catch (error) {
      console.error('Falha ao cadastrar família:', error);
      showMessage('Não foi possível conectar ao Supabase. Tente novamente.', true);
    } finally {
      isSubmitting = false;
      if (submitButton) submitButton.disabled = false;
    }
  });
}());
