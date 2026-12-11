(() => {
  'use strict';

  const tableGreeting = 'Hola, quisiera realizar una reserva en Brasa. ¿Podrían indicarme la disponibilidad?';
  const deliveryGreeting = 'Hola, quisiera hacer un pedido a domicilio en Brasa. ¿Podrían confirmar la disponibilidad y el costo de entrega?';

  function whatsappLink(number, message) {
    const digits = number.trim().replace(/^\+/, '');
    const example = !/^[1-9]\d{7,14}$/.test(digits);
    const recipient = example ? '' : digits;
    return { url: 'https://wa.me/' + recipient + '?text=' + encodeURIComponent(message), example };
  }

  function reservationLink(number) {
    return whatsappLink(number, tableGreeting);
  }

  function deliveryLink(number) {
    return whatsappLink(number, deliveryGreeting);
  }

  globalThis.brasaReservations = { reservationLink, deliveryLink };
})();
