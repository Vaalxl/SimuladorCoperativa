// Definición del mapeo de nombres de bancos
const bankNames = {
    'pichincha': 'Banco Pichincha',
    'pacifico': 'Banco del Pacífico',
    'produbanco': 'Produbanco',
    'guayaquil': 'Banco Guayaquil'
};

// Mapeo de nombres de bancos a archivos de logo
const bankLogos = {
    'Banco Pichincha': 'banco_pichincha.png',
    'Banco del Pacífico': 'banco_pacifico.png',
    'Produbanco': 'produbanco.png',
    'Banco Guayaquil': 'banco_guayaquil.png',
    'Mi Banco': null // No tiene logo porque es el banco propio
};

document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticación
    if (localStorage.getItem('isAuthenticated') !== 'true') {
        window.location.href = '../index.html';
        return;
    }

    // Cargar datos del usuario
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        console.error('No se encontraron datos del usuario');
        localStorage.clear();
        window.location.replace('../index.html');
        return;
    }

    // Obtener los botones de agregar beneficiario
    const accountOptions = document.querySelectorAll('.account-option');
    
    // Agregar eventos de clic a los botones de agregar
    accountOptions.forEach((button, index) => {
        button.addEventListener('click', function() {
            let url;
            switch(index) {
                case 0: // Beneficiario interno
                    url = 'add-beneficiary.html?type=internal&from=accounts';
                    break;
                case 1: // Beneficiario interbancario
                    url = 'add-beneficiary.html?type=external&from=accounts';
                    break;
                case 2: // Tarjeta
                    url = 'add-beneficiary.html?type=card&from=accounts';
                    break;
            }
            if (url) {
                window.location.href = url;
            }
        });
    });

    // Manejo de las pestañas
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remover clase activa de todos los botones
            tabButtons.forEach(btn => btn.classList.remove('active'));
            // Agregar clase activa al botón clickeado
            button.classList.add('active');

            // Ocultar todos los contenidos
            tabContents.forEach(content => content.style.display = 'none');
            // Mostrar el contenido correspondiente
            const tabId = `${button.dataset.tab}AccountsTab`;
            document.getElementById(tabId === 'cardsAccountsTab' ? 'cardsTab' : tabId).style.display = 'block';

            // Cargar los datos correspondientes
            loadAccountsData(button.dataset.tab);
        });
    });

    // Función para crear los botones de acción
    function createActionButtons() {
        const actionDiv = document.createElement('div');
        actionDiv.className = 'action-buttons';

        const transferBtn = document.createElement('button');
        transferBtn.className = 'action-button transfer-btn';
        transferBtn.innerHTML = `
            <img src="../assets/transfers.svg" 
                alt="Transferir" 
                width="20" height="20" 
                style="filter: invert(56%) sepia(70%) saturate(496%) hue-rotate(52deg) brightness(92%) contrast(86%);" />
            Transferir`;

        transferBtn.onclick = function(e) {
            const row = e.target.closest('tr');
            const accountNumber = row.cells[0].textContent;
            const beneficiaryName = row.cells[1].textContent;
            
            // Obtener el tipo de cuenta del beneficiario actual
            const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
            const beneficiary = beneficiaries.find(b => b.accountNumber === accountNumber);
            
            if (!beneficiary) return;

            // Convertir el nombre del banco al código correspondiente
            let bankCode = '';
            if (beneficiary.type === 'external') {
                for (const [code, name] of Object.entries(bankNames)) {
                    if (name === beneficiary.bank) {
                        bankCode = code;
                        break;
                    }
                }
            }

            // Guardar datos temporales para el formulario de transferencia
            sessionStorage.setItem('transferTarget', JSON.stringify({
                accountNumber,
                beneficiaryName,
                type: beneficiary.type,
                bank: bankCode, // Guardamos el código del banco, no el nombre
                accountCategory: beneficiary.accountCategory,
                mail: beneficiary.mail
            }));

            // Redireccionar al formulario de transferencia correspondiente
            window.location.href = `transfers.html?type=${beneficiary.type === 'internal' ? 'internal' : 'external'}`;
        };

        const editBtn = document.createElement('button');
        editBtn.className = 'action-button edit-btn';
        editBtn.innerHTML = `
            <img src="../assets/edit.svg" 
                alt="Transferir" 
                width="20" height="20" 
                style="filter: invert(64%) sepia(49%) saturate(7473%) hue-rotate(175deg) brightness(101%) contrast(101%);" />
            Editar`;

        editBtn.onclick = function(e) {
            const row = e.target.closest('tr');
            const accountNumber = row.cells[0].textContent;
            
            // Obtener los datos completos del beneficiario
            const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
            const beneficiary = beneficiaries.find(b => b.accountNumber === accountNumber);
            
            if (!beneficiary) return;

            // Convertir el nombre del banco al código correspondiente para cuentas externas y tarjetas
            let bankCode = '';
            if (beneficiary.type === 'external' || beneficiary.type === 'card') {
                for (const [code, name] of Object.entries(bankNames)) {
                    if (name === beneficiary.bank) {
                        bankCode = code;
                        break;
                    }
                }
            }

            // Guardar datos temporales para el formulario de edición
            sessionStorage.setItem('editBeneficiary', JSON.stringify({
                name: beneficiary.name,
                accountName: beneficiary.accountName, // Alias del beneficiario
                type: beneficiary.type,
                accountNumber: beneficiary.accountNumber,
                accountCategory: beneficiary.accountCategory,
                identificationNumber: beneficiary.identificationNumber,
                identificationType: beneficiary.identificationType || 'cedula', // valor por defecto si no existe
                bank: bankCode || beneficiary.bank, // usar el código si se encontró, sino el nombre original
                mail: beneficiary.mail,
                phone: beneficiary.phone,
                isEdit: true // Flag para indicar que es una edición
            }));

            // Redirigir al formulario correspondiente
            let formType;
            switch(beneficiary.type) {
                case 'internal':
                    formType = 'internal';
                    break;
                case 'external':
                    formType = 'external';
                    break;
                case 'card':
                    formType = 'card';
                    break;
                default:
                    console.error('Tipo de beneficiario no válido');
                    return;
            }
            
            window.location.href = `add-beneficiary.html?type=${formType}&from=accounts`;
        };

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'action-button delete-btn';
        deleteBtn.innerHTML = `
            <img src="../assets/delete.svg" 
                alt="Transferir" 
                width="20" height="20" 
                style="filter: invert(18%) sepia(86%) saturate(3207%) hue-rotate(341deg) brightness(89%) contrast(103%);" />
            Eliminar`;

        deleteBtn.onclick = function(e) {
            const row = e.target.closest('tr');
            const accountNumber = row.cells[0].textContent;
            const beneficiaryName = row.cells[1].textContent;
            
            // Determinar el tipo de elemento (cuenta o tarjeta)
            const activeTab = document.querySelector('.tab-button.active');
            const itemType = activeTab.dataset.tab === 'cards' ? 'tarjeta' : 'cuenta';
            
            // Mostrar modal de confirmación
            showDeleteConfirmationModal(itemType, beneficiaryName, accountNumber);
        };

        actionDiv.appendChild(transferBtn);
        actionDiv.appendChild(editBtn);
        actionDiv.appendChild(deleteBtn);

        return actionDiv;
    }

    // Función para cargar los datos de las cuentas
    function loadAccountsData(type) {
        console.log('Cargando datos para el tipo:', type);
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
        console.log('Beneficiarios cargados:', beneficiaries);
        
        const tbody = document.getElementById(
            type === 'cards' ? 'cardsBody' : 
            type === 'external' ? 'externalAccountsBody' : 
            'internalAccountsBody'
        );

        if (!tbody) {
            console.error('No se encontró el tbody para el tipo:', type);
            return;
        }

        // Limpiar completamente la tabla de múltiples formas
        tbody.innerHTML = '';
        while (tbody.firstChild) {
            tbody.removeChild(tbody.firstChild);
        }
        
        // Forzar que el navegador procese la limpieza
        tbody.offsetHeight;

        // Ajustar el tipo para el filtrado
        const filterType = type === 'cards' ? 'card' : type;
        const filteredBeneficiaries = beneficiaries.filter(b => b.type === filterType);

        if (filteredBeneficiaries.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = type === 'external' ? 6 : 5;
            td.textContent = 'Sin datos';
            td.style.textAlign = 'center';
            td.style.padding = '20px';
            tr.appendChild(td);
            tbody.appendChild(tr);
            return;
        }

        filteredBeneficiaries.forEach(beneficiary => {
            const tr = document.createElement('tr');
            
            // Nro. Cuenta
            const tdAccount = document.createElement('td');
            tdAccount.textContent = beneficiary.accountNumber;
            tr.appendChild(tdAccount);

            // Beneficiario
            const tdName = document.createElement('td');
            
            // Crear contenedor para el nombre principal
            const nameDiv = document.createElement('div');
            nameDiv.textContent = beneficiary.name;
            nameDiv.style.fontWeight = 'normal';
            tdName.appendChild(nameDiv);
            
            // Crear contenedor para el alias si existe
            if (beneficiary.accountName && beneficiary.accountName !== beneficiary.name) {
                const aliasDiv = document.createElement('div');
                aliasDiv.style.fontStyle = 'italic';
                aliasDiv.style.fontSize = '0.9em';
                aliasDiv.style.color = '#666';
                aliasDiv.style.marginTop = '2px';
                
                // Crear el texto del alias con "Alias:" en negrita
                const aliasLabel = document.createElement('strong');
                aliasLabel.textContent = 'Alias: ';
                aliasDiv.appendChild(aliasLabel);
                
                const aliasText = document.createTextNode(beneficiary.accountName);
                aliasDiv.appendChild(aliasText);
                
                tdName.appendChild(aliasDiv);
            }
            
            tr.appendChild(tdName);

            // Entidad financiera (para cuentas interbancarias y tarjetas)
            if (type === 'external' || type === 'cards') {
                const tdBank = document.createElement('td');
                
                // Crear contenedor flex para logo y nombre
                const bankContainer = document.createElement('div');
                bankContainer.style.display = 'flex';
                bankContainer.style.alignItems = 'center';
                bankContainer.style.gap = '8px';
                
                // Agregar logo si existe
                const logoFile = bankLogos[beneficiary.bank];
                if (logoFile) {
                    const logoImg = document.createElement('img');
                    logoImg.src = `../assets/${logoFile}`;
                    logoImg.alt = beneficiary.bank;
                    logoImg.style.width = '24px';
                    logoImg.style.height = '24px';
                    logoImg.style.borderRadius = '4px';
                    logoImg.style.objectFit = 'contain';
                    
                    // Manejar error de carga de imagen
                    logoImg.onerror = function() {
                        this.style.display = 'none';
                    };
                    
                    bankContainer.appendChild(logoImg);
                }
                
                // Agregar nombre del banco
                const bankName = document.createElement('span');
                bankName.textContent = beneficiary.bank;
                bankContainer.appendChild(bankName);
                
                tdBank.appendChild(bankContainer);
                tr.appendChild(tdBank);
            }

            // Tipo de cuenta (excepto para tarjetas)
            if (type !== 'cards') {
                const tdType = document.createElement('td');
                tdType.textContent = beneficiary.accountCategory;
                tdType.style.textTransform = 'capitalize';
                tr.appendChild(tdType);
            }

            // Email
            const tdEmail = document.createElement('td');
            tdEmail.textContent = beneficiary.mail || '-';
            tr.appendChild(tdEmail);

            // Acciones
            const tdActions = document.createElement('td');
            tdActions.appendChild(createActionButtons());
            tr.appendChild(tdActions);

            tbody.appendChild(tr);
        });
        
        console.log(`Tabla de ${type} actualizada con ${filteredBeneficiaries.length} elementos`);
        
        // Forzar múltiples actualizaciones del DOM para garantizar la renderización
        tbody.offsetHeight; // Forzar reflow
        tbody.scrollTop = tbody.scrollTop; // Forzar repaint
        
        // Dispatch event para notificar que la tabla fue actualizada
        const tableUpdateEvent = new CustomEvent('tableUpdated', { 
            detail: { type: type, count: filteredBeneficiaries.length } 
        });
        document.dispatchEvent(tableUpdateEvent);
    }

    // Función para eliminar el beneficiario
    function deleteBeneficiary(accountNumber, beneficiaryName) {
        console.log('Intentando eliminar:', { accountNumber, beneficiaryName });
        
        // Obtener los beneficiarios actuales
        const beneficiaries = JSON.parse(localStorage.getItem('beneficiaries')) || [];
        console.log('Beneficiarios antes de eliminar:', beneficiaries);
        
        // Encontrar el beneficiario a eliminar (buscar por número de cuenta)
        const beneficiaryToDelete = beneficiaries.find(b => 
            b.accountNumber === accountNumber || 
            b.accountNumber === accountNumber.trim()
        );
        
        if (!beneficiaryToDelete) {
            console.error('Beneficiario no encontrado. Número buscado:', accountNumber);
            console.log('Números disponibles:', beneficiaries.map(b => b.accountNumber));
            return;
        }
        
        console.log('Beneficiario encontrado para eliminar:', beneficiaryToDelete);
        
        // Eliminar el beneficiario de la lista
        const updatedBeneficiaries = beneficiaries.filter(b => b.id !== beneficiaryToDelete.id);
        
        console.log('Beneficiarios después de eliminar:', updatedBeneficiaries);
        
        // Guardar la lista actualizada
        localStorage.setItem('beneficiaries', JSON.stringify(updatedBeneficiaries));
        
        // Recargar los datos de la tabla actual inmediatamente
        const activeTab = document.querySelector('.tab-button.active');
        if (activeTab) {
            const tabType = activeTab.dataset.tab;
            console.log('Recargando tabla del tipo:', tabType);
            
            // Actualización inmediata sin setTimeout
            loadAccountsData(tabType);
            console.log('Primera actualización completada');
            
            // Forzar una segunda actualización por si la primera no se renderizó
            requestAnimationFrame(() => {
                loadAccountsData(tabType);
                console.log('Segunda actualización completada');
            });
            
            // Como último recurso, una tercera actualización con setTimeout mínimo
            setTimeout(() => {
                loadAccountsData(tabType);
                console.log('Tercera actualización completada');
                
                // Forzar el refresco visual completo de la tabla
                const tableElement = document.querySelector('.tab-content[style*="block"] table');
                if (tableElement) {
                    tableElement.style.display = 'none';
                    tableElement.offsetHeight; // Forzar reflow
                    tableElement.style.display = 'table';
                }
            }, 10);
        }
        
        console.log(`Beneficiario ${beneficiaryName} eliminado exitosamente`);
    }

    // Hacer la función deleteBeneficiary accesible globalmente
    window.deleteBeneficiary = deleteBeneficiary;

    // Cargar datos iniciales (cuentas internas)
    loadAccountsData('internal');
});

// Función para mostrar el modal de confirmación de eliminación
function showDeleteConfirmationModal(itemType, beneficiaryName, accountNumber) {
    const modal = document.getElementById('deleteConfirmationModal');
    const warningText = document.getElementById('deleteWarningText');
    const cancelBtn = document.getElementById('exitModalClose');
    const confirmBtn = document.getElementById('exitModalConfirm');
    
    if (modal && warningText && cancelBtn && confirmBtn) {
        // Configurar texto del modal según el tipo
        warningText.textContent = `¿Está seguro de eliminar esta ${itemType}?`;
        
        // Mostrar modal
        modal.classList.add('active');
        
        // Limpiar eventos anteriores para evitar múltiples listeners
        cancelBtn.replaceWith(cancelBtn.cloneNode(true));
        confirmBtn.replaceWith(confirmBtn.cloneNode(true));
        
        // Obtener referencias a los nuevos elementos
        const newCancelBtn = document.getElementById('exitModalClose');
        const newConfirmBtn = document.getElementById('exitModalConfirm');
        
        // Configurar botón cancelar
        newCancelBtn.onclick = () => {
            modal.classList.remove('active');
        };
        
        // Configurar botón confirmar
        newConfirmBtn.onclick = () => {
            // Realizar la eliminación
            deleteBeneficiary(accountNumber, beneficiaryName);
            modal.classList.remove('active');
        };
        
        // Cerrar modal al hacer clic fuera del contenido
        modal.onclick = (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        };
        
        // Cerrar modal con tecla ESC
        const handleEscKey = (e) => {
            if (e.key === 'Escape' && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.removeEventListener('keydown', handleEscKey);
            }
        };
        document.addEventListener('keydown', handleEscKey);
    }
}