
// CONFIGURACIÓN GLOBAL Y VARIABLES DEL GRÁFICO

const URL_BACKEND = "https://quant-trading-platform-eulw.onrender.com/api/v1";

let chart;
let candlestickSeries;
let lineSeries;
let bbUpperSeries;
let bbLowerSeries;
let macdHistSeries;

/**
 * Muestra una notificación flotante no bloqueante en pantalla
 * (reemplaza alert() para una mejor experiencia de usuario).
 * @param {string} mensaje - Texto a mostrar.
 * @param {'error'|'info'} tipo - Estilo visual de la notificación.
 */
function mostrarNotificacion(mensaje, tipo = "error") {
    let toast = document.getElementById("quant-toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "quant-toast";
        Object.assign(toast.style, {
            position: "fixed",
            bottom: "20px",
            right: "20px",
            padding: "12px 18px",
            borderRadius: "8px",
            color: "#ffffff",
            fontFamily: "sans-serif",
            fontSize: "14px",
            fontWeight: "500",
            boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
            zIndex: "9999",
            transition: "opacity 0.3s ease",
            maxWidth: "360px"
        });
        document.body.appendChild(toast);
    }

    toast.style.backgroundColor = tipo === "error" ? "#ef5350" : "#2962ff";
    toast.textContent = mensaje;
    toast.style.opacity = "1";
    toast.style.display = "block";

    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => {
            toast.style.display = "none";
        }, 300);
    }, 4500);
}


// INICIALIZACIÓN DEL GRÁFICO (TRADINGVIEW LIGHTWEIGHT)

document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("tvchart");
    if (!container) {
        console.error("No se encontró el contenedor #tvchart en el HTML.");
        return;
    }

    const chartOptions = {
        layout: {
            textColor: "#d1d4dc",
            background: { type: "solid", color: "#1e222d" }
        },
        grid: {
            vertLines: { color: "#2b2b43" },
            horzLines: { color: "#2b2b43" }
        },
        timeScale: {
            timeVisible: true,
            secondsVisible: false
        }
    };

    // Crear la instancia principal del gráfico
    chart = LightweightCharts.createChart(container, chartOptions);

    // Serie principal: Velas japonesas
    candlestickSeries = chart.addCandlestickSeries({
        upColor: "#26a69a",
        downColor: "#ef5350",
        borderVisible: false,
        wickUpColor: "#26a69a",
        wickDownColor: "#ef5350"
    });

    // Dejar margen inferior en la escala principal para el histograma MACD
    chart.priceScale("right").applyOptions({
        scaleMargins: { top: 0.08, bottom: 0.25 }
    });

    // Indicador 1: Bandas de Bollinger (Superior e Inferior)
    bbUpperSeries = chart.addLineSeries({
        color: "rgba(156, 39, 176, 0.75)",
        lineWidth: 1,
        lineStyle: 2, // Línea discontinua
        priceLineVisible: false,
        lastValueVisible: false
    });

    bbLowerSeries = chart.addLineSeries({
        color: "rgba(156, 39, 176, 0.75)",
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false
    });

    // Indicador 2: Histograma del MACD en la franja inferior
    macdHistSeries = chart.addHistogramSeries({
        priceFormat: { type: "price", precision: 4, minMove: 0.0001 },
        priceScaleId: "macd", // Escala independiente para no distorsionar precios
        lastValueVisible: false,
        priceLineVisible: false
    });

    chart.priceScale("macd").applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 }
    });

    // Serie de proyección: Línea de predicción Machine Learning
    lineSeries = chart.addLineSeries({
        color: "#2962ff",
        lineWidth: 2,
        lineStyle: 1, // Línea punteada
        crosshairMarkerVisible: true
    });

    // Ajustar el tamaño del gráfico automáticamente si cambia la ventana
    window.addEventListener("resize", () => {
        if (chart && container) {
            chart.applyOptions({
                width: container.clientWidth,
                height: container.clientHeight
            });
        }
    });

    // Cargar el dashboard con los datos iniciales al cargar la página
    cargarDashboard();
});


// CARGA DE DATOS DE MERCADO, INDICADORES Y PREDICCIÓN ML

async function cargarDashboard() {
    const tickerInput = document.getElementById("tickerInput");
    const plazoInput = document.getElementById("plazoPrediccion");

    const ticker = tickerInput ? tickerInput.value.trim().toUpperCase() : "";
    const plazo = plazoInput ? plazoInput.value : "15";

    if (!ticker) {
        mostrarNotificacion("Ingresa un ticker válido (ej. SPY, AAPL, BTC-USD).");
        return;
    }

    try {
        // Limpiar series anteriores antes de cargar el nuevo activo
        lineSeries.setData([]);
        bbUpperSeries.setData([]);
        bbLowerSeries.setData([]);
        macdHistSeries.setData([]);

        // Fetch de datos históricos e indicadores técnicos
        const resMercado = await fetch(`${URL_BACKEND}/mercado/${ticker}?periodo=6mo`);
        if (!resMercado.ok) {
            const errData = await resMercado.json().catch(() => ({}));
            throw new Error(errData.detail || "Error al obtener datos del mercado");
        }

        const dataMercado = await resMercado.json();

        // Formatear velas, Bandas de Bollinger e Histograma MACD para TradingView
        const chartData = [];
        const bbUpperData = [];
        const bbLowerData = [];
        const macdHistData = [];

        Object.entries(dataMercado.datos_historicos).forEach(([fecha, valores]) => {
            const time = fecha.split(" ")[0];

            chartData.push({
                time,
                open: valores.Open,
                high: valores.High,
                low: valores.Low,
                close: valores.Close
            });

            // Graficar Bandas de Bollinger solo cuando ya existen valores válidos
            if (valores.BB_Upper && valores.BB_Upper > 0 && valores.BB_Lower && valores.BB_Lower > 0) {
                bbUpperData.push({ time, value: valores.BB_Upper });
                bbLowerData.push({ time, value: valores.BB_Lower });
            }

            // Graficar Histograma del MACD (verde positivo, rojo negativo)
            if (valores.MACD_Hist !== undefined && valores.MACD_Hist !== 0) {
                macdHistData.push({
                    time,
                    value: valores.MACD_Hist,
                    color: valores.MACD_Hist >= 0
                        ? "rgba(38, 166, 154, 0.55)"
                        : "rgba(239, 83, 80, 0.55)"
                });
            }
        });

        candlestickSeries.setData(chartData);
        bbUpperSeries.setData(bbUpperData);
        bbLowerSeries.setData(bbLowerData);
        macdHistSeries.setData(macdHistData);

        // Fetch de la predicción de Machine Learning Multi-Step
        const resML = await fetch(`${URL_BACKEND}/prediccion/${ticker}?dias_futuro=${plazo}`);
        if (!resML.ok) {
            const errData = await resML.json().catch(() => ({}));
            throw new Error(errData.detail || "Error al obtener la predicción");
        }

        const dataML = await resML.json();

        // Actualizar métricas en el panel lateral
        const elPrecioActual = document.getElementById("precioActual");
        if (elPrecioActual) {
            elPrecioActual.innerText = `$${dataML.precio_cierre_actual}`;
        }

        const spanPrediccion = document.getElementById("prediccionDireccion");
        if (spanPrediccion) {
            spanPrediccion.innerText = dataML.tendencia_general;
            spanPrediccion.className = dataML.tendencia_general === "Alcista" ? "alcista" : "bajista";
        }

        const spanVariacion = document.getElementById("variacionEstimada");
        if (spanVariacion) {
            const signo = dataML.variacion_total_estimada_pct > 0 ? "+" : "";
            spanVariacion.innerText = `${signo}${dataML.variacion_total_estimada_pct}%`;
            spanVariacion.style.color = dataML.variacion_total_estimada_pct >= 0 ? "#26a69a" : "#ef5350";
        }

        // Auto-completar el precio Spot en la calculadora de opciones
        const bsSpot = document.getElementById("bs-spot");
        if (bsSpot) {
            bsSpot.value = dataML.precio_cierre_actual;
        }

        // Dibujar la línea de predicción conectando desde la última vela histórica
        if (chartData.length > 0 && Array.isArray(dataML.predicciones_diarias)) {
            const lastHistoricalData = chartData[chartData.length - 1];
            const predictionLineData = [
                {
                    time: lastHistoricalData.time,
                    value: dataML.precio_cierre_actual
                }
            ];

            dataML.predicciones_diarias.forEach((pred) => {
                predictionLineData.push({
                    time: pred.fecha,
                    value: pred.precio_estimado
                });
            });

            lineSeries.setData(predictionLineData);
        }

        // Ajustar el zoom para abarcar el histórico y la proyección
        chart.timeScale().fitContent();

    } catch (error) {
        console.error("Error detallado en cargarDashboard:", error);
        mostrarNotificacion(`Fallo en la conexión: ${error.message}`);
    }
}


// CALCULADORA DE OPCIONES (BLACK-SCHOLES)

async function calcularBlackScholes() {
    const S = document.getElementById("bs-spot")?.value;
    const K = document.getElementById("bs-strike")?.value;
    const T = document.getElementById("bs-tiempo")?.value;
    const r = document.getElementById("bs-tasa")?.value;
    const sigma = document.getElementById("bs-vol")?.value;
    const tipo = document.getElementById("bs-tipo")?.value || "call";

    if (!S || !K || !T || !r || !sigma) {
        mostrarNotificacion("Por favor, completa todos los campos de la calculadora.");
        return;
    }

    try {
        const url = new URL(`${URL_BACKEND}/opciones/black-scholes`);
        url.searchParams.append("S", S);
        url.searchParams.append("K", K);
        url.searchParams.append("T", T);
        url.searchParams.append("r", r);
        url.searchParams.append("sigma", sigma);
        url.searchParams.append("tipo", tipo);

        const res = await fetch(url);
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.detail || "Error al calcular el precio teórico");
        }

        const elResultado = document.getElementById("bs-resultado");
        if (elResultado) {
            elResultado.innerText = `$${parseFloat(data.precio_teorico).toFixed(2)}`;
        }
    } catch (error) {
        console.error("Error en Black-Scholes:", error);
        mostrarNotificacion(`Error al calcular: ${error.message}`);
    }
}