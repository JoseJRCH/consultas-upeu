document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("whatsappBtn");
    const form = document.getElementById("whatsappForm");
    const close = document.getElementById("closeForm");
    const formSend = document.getElementById("formSend");

    btn.addEventListener("click", (e) => {
        e.preventDefault();
        form.classList.add("show");
    });

    close.addEventListener("click", () => {
        form.classList.remove("show");
    });

    formSend.addEventListener("submit", (e) => {
        e.preventDefault();
        let nombre = document.getElementById("nombre").value;
        let dni = document.getElementById("dni").value;
        let mensaje = document.getElementById("mensaje").value;

        let url = `https://wa.me/51997952113?text=Hola, soy ${nombre} (DNI: ${dni}). %0A${mensaje}`;
        window.open(url, "_blank");

        form.classList.remove("show");
    });
});
