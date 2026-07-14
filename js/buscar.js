// Busca de famílias e registro de entregas sem recarregar a página.
(function initializeDonationPage() {
  const searchForm = document.getElementById('buscar-familia-form');
  const donationForm = document.getElementById('registrar-doacao-form');
  const searchMessage = document.getElementById('buscar-message');
  const donationMessage = document.getElementById('doacao-message');
  const familyDetails = document.getElementById('familia-encontrada');
  const familyName = document.getElementById('familia-responsavel');
  const familyAddress = document.getElementById('familia-endereco');
  const familyDependents = document.getElementById('familia-dependentes');
  const donationHistory = document.getElementById('historico-doacoes');
  let selectedFamily = null;
  let isRegisteringDonation = false;

  if (!searchForm || !donationForm) return;

  function showMessage(element, message, isError) {
    element.textContent = message;
    element.hidden = false;
    element.style.color = isError ? '#A85F25' : '#6B4F3A';
  }

  function normalizeCpf(cpf) {
    return cpf.replace(/[.-]/g, '');
  }

  function hideFamily() {
    selectedFamily = null;
    familyDetails.hidden = true;
    donationForm.hidden = true;
    donationHistory.replaceChildren();
  }

  function formatDate(dateValue) {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date(dateValue));
  }

  function renderDonationHistory(donations) {
    donationHistory.replaceChildren();

    if (donations.length === 0) {
      const emptyItem = document.createElement('p');
      emptyItem.textContent = 'Nenhuma entrega registrada para esta família.';
      donationHistory.append(emptyItem);
      return;
    }

    donations.forEach(function appendDonation(donation) {
      const item = document.createElement('p');
      const observation = donation.observacao ? ` — ${donation.observacao}` : '';
      item.textContent = `${formatDate(donation.entregue_em)}: ${donation.quantidade} ${donation.tipo}${observation}`;
      donationHistory.append(item);
    });
  }

  async function loadDonationHistory(familyId) {
    const { data, error } = await window.supabaseClient
      .from('doacoes')
      .select('tipo, quantidade, observacao, entregue_em')
      .eq('familia_id', familyId)
      .order('entregue_em', { ascending: false });

    if (error) {
      console.error('Falha ao carregar histórico de doações:', error);
      showMessage(searchMessage, 'Não foi possível carregar o histórico de doações.', true);
      return;
    }

    renderDonationHistory(data);
  }

  function showFamily(family) {
    selectedFamily = family;
    familyName.textContent = family.responsavel;
    familyAddress.textContent = `${family.endereco}, ${family.numero}`;
    familyDependents.textContent = String(family.quantidade_dependentes);
    familyDetails.hidden = false;
    donationForm.hidden = false;
  }

  async function searchFamilyByCpf(cpf) {
    const { data, error } = await window.supabaseClient
      .from('familias')
      .select('id, responsavel, endereco, numero, quantidade_dependentes')
      .eq('cpf', cpf)
      .maybeSingle();

    if (error) {
      console.error('Falha ao buscar família:', error);
      showMessage(searchMessage, 'Não foi possível buscar a família. Tente novamente.', true);
      return;
    }

    if (!data) {
      hideFamily();
      showMessage(searchMessage, 'Nenhuma família foi encontrada para este CPF.', true);
      return;
    }

    showFamily(data);
    showMessage(searchMessage, 'Família encontrada.', false);
    await loadDonationHistory(data.id);
  }

  searchForm.addEventListener('submit', async function handleSearch(event) {
    event.preventDefault();
    const cpf = normalizeCpf(searchForm.elements.cpf.value);

    if (!/^\d{11}$/.test(cpf)) {
      hideFamily();
      showMessage(searchMessage, 'Informe um CPF com 11 dígitos.', true);
      return;
    }

    if (!window.supabaseClient) {
      showMessage(searchMessage, 'Não foi possível conectar ao Supabase. Tente novamente.', true);
      return;
    }

    await searchFamilyByCpf(cpf);
  });

  donationForm.addEventListener('submit', async function handleDonation(event) {
    event.preventDefault();
    if (!selectedFamily || isRegisteringDonation) return;

    const quantityText = donationForm.elements.quantidade.value.trim();
    const quantity = Number(quantityText);
    const observation = donationForm.elements.observacao.value.trim();

    if (!/^\d+$/.test(quantityText) || !Number.isSafeInteger(quantity) || quantity <= 0) {
      showMessage(donationMessage, 'Informe uma quantidade inteira maior que zero.', true);
      return;
    }

    const submitButton = donationForm.querySelector('button[type="submit"]');
    isRegisteringDonation = true;
    if (submitButton) submitButton.disabled = true;

    try {
      const { data: userData, error: userError } = await window.supabaseClient.auth.getUser();
      if (userError || !userData.user) {
        showMessage(donationMessage, 'Sua sessão expirou. Entre novamente para registrar a entrega.', true);
        return;
      }

      const { error } = await window.supabaseClient
        .from('doacoes')
        .insert({
          familia_id: selectedFamily.id,
          criado_por: userData.user.id,
          tipo: 'cesta_basica',
          quantidade: quantity,
          observacao: observation || null
        });

      if (error) {
        console.error('Falha ao registrar doação:', error);
        showMessage(donationMessage, 'Não foi possível registrar a entrega. Tente novamente.', true);
        return;
      }

      donationForm.reset();
      showMessage(donationMessage, 'Entrega registrada com sucesso.', false);
      await loadDonationHistory(selectedFamily.id);
    } catch (error) {
      console.error('Falha ao registrar doação:', error);
      showMessage(donationMessage, 'Não foi possível conectar ao Supabase. Tente novamente.', true);
    } finally {
      isRegisteringDonation = false;
      if (submitButton) submitButton.disabled = false;
    }
  });
}());
