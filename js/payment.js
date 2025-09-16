// Модуль оплаты
const PaymentModule = (() => {
    let selectPlanBtns = null;
    let processPaymentBtn = null;
    let selectedPlanElement = null;
    let planPriceElement = null;
    
    let selectedPlan = null;
    let selectedPrice = null;
    
    const init = () => {
        selectPlanBtns = document.querySelectorAll('.select-plan');
        processPaymentBtn = document.getElementById('processPayment');
        selectedPlanElement = document.getElementById('selectedPlan');
        planPriceElement = document.getElementById('planPrice');
        
        setupEventListeners();
    };
    
    const setupEventListeners = () => {
        // Выбор тарифного плана
        selectPlanBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!AuthModule.getCurrentUser()) {
                    alert('Для выбора тарифа необходимо авторизоваться');
                    ModalModule.openModal('loginModal');
                    return;
                }
                
                selectedPlan = e.target.dataset.plan;
                selectedPrice = e.target.dataset.price;
                
                selectedPlanElement.textContent = e.target.dataset.plan.toUpperCase();
                planPriceElement.textContent = `${e.target.dataset.price}₽/месяц`;
                
                ModalModule.openModal('paymentModal');
            });
        });
        
        // Обработка оплаты
        if (processPaymentBtn) {
            processPaymentBtn.addEventListener('click', () => {
                if (selectedPlan && selectedPrice) {
                    // В реальном приложении здесь будет перенаправление на платежный шлюз
                    alert(`Перенаправление на страницу оплаты тарифа ${selectedPlan} за ${selectedPrice}₽`);
                    
                    // Имитация успешной оплаты
                    setTimeout(() => {
                        alert('Оплата прошла успешно! Тариф активирован.');
                        ModalModule.closeAllModals();
                        
                        // Обновляем данные пользователя
                        const currentUser = AuthModule.getCurrentUser();
                        if (currentUser) {
                            currentUser.subscription = selectedPlan;
                            localStorage.setItem('soundai_currentUser', JSON.stringify(currentUser));
                            
                            // Обновляем пользователя в "базе данных"
                            let users = JSON.parse(localStorage.getItem('soundai_users')) || [];
                            const userIndex = users.findIndex(u => u.id === currentUser.id);
                            if (userIndex !== -1) {
                                users[userIndex].subscription = selectedPlan;
                                localStorage.setItem('soundai_users', JSON.stringify(users));
                            }
                        }
                    }, 1000);
                }
            });
        }
    };
    
    return {
        init
    };
})();