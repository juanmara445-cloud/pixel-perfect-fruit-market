# Número de WhatsApp y respuestas automáticas

## Lo que verá el administrador

- Una nueva sección **«WhatsApp y pedidos»** dentro del panel existente.
- Un campo para cambiar el número que recibe los pedidos, incluido el prefijo del país, con validación y una explicación sencilla.
- Un interruptor para activar o pausar las respuestas automáticas.
- Un cuadro para personalizar la respuesta. Podrá usar `{nombre}` y `{total}`; la tienda los sustituirá por los datos del pedido.
- Texto inicial propuesto: «Hola {nombre}, hemos recibido tu pedido por un total aproximado de {total}. Te confirmaremos disponibilidad y hora por aquí. Gracias».
- Un estado claro de la conexión. Mientras WhatsApp Business no esté conectado, se podrán guardar el número y el texto, pero no se enviarán respuestas automáticas.

## Funcionamiento para los clientes

- Todos los botones de WhatsApp —contacto, ofertas, consultas y carrito— usarán el número guardado por el administrador.
- Al recibir un pedido generado por la web, WhatsApp contestará una sola vez con el texto personalizado.
- Solo se responderá automáticamente a los pedidos reconocibles de la web; las demás conversaciones no recibirán respuestas automáticas.
- El diseño, los productos, el carrito y el resto de los textos de la tienda se mantendrán igual.

## Conexión de WhatsApp Business

- La respuesta automática real necesita conectar la cuenta de WhatsApp Business del negocio mediante Lovable y usar el mismo número configurado para recibir pedidos.
- La conexión requiere autorización del usuario y la configuración de Meta. No se realizará sin que la apruebe en la tarjeta de conexión.
- Si ese número ya envía avisos a otro proyecto de Lovable, elegir este proyecto cambiará el destino de esos avisos; se avisará antes de hacerlo.

## Detalles técnicos

- Crear una configuración única de tienda en la base de datos para el número, el texto y el estado de la respuesta automática. Lectura pública de los datos necesarios; modificaciones exclusivas del administrador.
- Añadir el receptor firmado `POST /api/public/whatsapp/webhook`, con verificación de cada entrega y almacenamiento durable antes de procesarla.
- Guardar mensajes entrantes, respuestas pendientes, mensajes enviados y estados de entrega. El procesamiento será repetible sin generar respuestas duplicadas, con recuperación de trabajos pendientes en entregas posteriores.
- Extraer el nombre y el total del mensaje de pedido ya generado por el carrito. Las respuestas serán plantillas deterministas, sin IA.
- Mantener los avisos de Meta y sus estados asociados al mensaje correcto, incluso si llegan antes de guardar el envío.

## Comprobaciones

- Cambiar el número desde el panel y comprobar que los enlaces de pedido lo utilizan.
- Confirmar que un cliente sin rol de administrador no puede modificar la configuración.
- Probar firma válida e inválida, duplicados, personalización, fallos de envío y actualizaciones de entrega.
- Tras la conexión real, hacer una prueba desde un teléfono: enviar un pedido y comprobar que llega una única respuesta personalizada.
