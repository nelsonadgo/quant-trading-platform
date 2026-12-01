# 📈 Quant Trading Platform

Plataforma web *full-stack* de finanzas cuantitativas para analizar activos financieros en tiempo real, visualizar indicadores técnicos institucionales, proyectar precios a múltiples horizontes con **Machine Learning** y valorar opciones financieras mediante el modelo **Black-Scholes**.

## 🏗️ Arquitectura del Proyecto

La aplicación utiliza una arquitectura desacoplada cliente-servidor:

* **Backend (`main.py` — Python + FastAPI):** Motor matemático y de datos desplegado en **Render**. Descarga series históricas desde Yahoo Finance (`yfinance`), calcula indicadores técnicos con Pandas puro, entrena modelos predictivos bajo demanda y expone una API REST documentada con Swagger (`/docs`).
* **Frontend (`quant-frontend/` — HTML5, CSS3, JavaScript):** Dashboard interactivo desplegado en **Vercel**. Emplea **TradingView Lightweight Charts (v4.1.1)** para renderizar velas japonesas, superposiciones técnicas, histogramas en escalas independientes y líneas de proyección, con notificaciones flotantes y ajuste automático de tamaño.

## 📊 Indicadores Técnicos Implementados

Todos los indicadores se calculan en el servidor usando `pandas` y `numpy`, sin dependencias externas de análisis técnico:

### 1. Media Móvil Simple (SMA 20)

Suaviza el ruido del precio en una ventana de 20 sesiones para identificar la dirección principal de la tendencia.

### 2. Índice de Fuerza Relativa (RSI 14)

Oscilador de momento en escala de $0$ a $100$ para detectar zonas de sobrecompra ($\gt 70$) y sobreventa ($\lt 30$):

$$
\text{RSI} = 100 - \frac{100}{1 + \text{RS}}
$$

### 3. Bandas de Bollinger (20, 2)

Miden la volatilidad y delimitan soportes y resistencias dinámicos alrededor de la media móvil usando dos desviaciones estándar ($\sigma$):

$$
\text{BB}_{\text{Upper}} = \text{SMA}_{20} + 2\sigma_{20}
$$

$$
\text{BB}_{\text{Lower}} = \text{SMA}_{20} - 2\sigma_{20}
$$

En el gráfico se muestran como líneas discontinuas violetas envolviendo las velas japonesas.

### 4. MACD (12, 26, 9)

Indicador de impulso (*momentum*) y cambios de tendencia basado en la diferencia entre medias móviles exponenciales:

$$
\text{MACD} = \text{EMA}_{12} - \text{EMA}_{26}
$$

$$
\text{Signal} = \text{EMA}_{9}(\text{MACD})
$$

$$
\text{Hist} = \text{MACD} - \text{Signal}
$$

En el gráfico el histograma se dibuja en la franja inferior con una escala independiente (verde para impulso positivo, rojo para negativo) para no distorsionar los precios.

## 🤖 Modelo de Predicción Multi-Step (Machine Learning)

El endpoint `/api/v1/prediccion/{ticker}?dias_futuro=N` proyecta el precio futuro a **1 día**, **15 días** o **30 días** mediante un modelo `RandomForestRegressor` (*Multi-Output*) de `scikit-learn`.

### Parámetros y Características (*Features*)

* **Datos de entrenamiento:** Últimos **5 años** de datos diarios del activo seleccionado.
* **Ventana de rezagos (*Lags*):** Analiza los últimos **30 días** ($t-30, \dots, t-1$) para predecir la trayectoria completa de los próximos $N$ días.
* **Configuración del modelo:** `RandomForestRegressor(n_estimators=100, random_state=42)`.
* **Visualización:** La trayectoria estimada se dibuja como una línea azul punteada desde el último cierre histórico, acompañada de la tendencia general (**Alcista / Bajista**) y la variación porcentual estimada.

Por cada día rezagado se toman 4 variables ($4 \times 30 = 120$ características en total):

1. **Precio de cierre (`Close`):** Nivel histórico del activo.
2. **RSI 14:** Fuerza relativa y agotamiento del movimiento.
3. **MACD:** Impulso y aceleración de la tendencia.
4. **Posición en Bandas de Bollinger (`BB_Pos`):** Ubicación relativa del precio dentro del canal de volatilidad.

La posición relativa dentro de las bandas se define como:

$$
\%B = \frac{\text{Close} - \text{BB}_{\text{Lower}}}{\text{BB}_{\text{Upper}} - \text{BB}_{\text{Lower}} + \epsilon}
$$

## 🧮 Calculadora de Opciones (Black-Scholes)

Módulo integrado para estimar el precio teórico justo de opciones europeas tipo **Call** y **Put**, autocompletando el precio *Spot* ($S$) con la cotización actual del activo consultado:

$$
C = S \cdot N(d_1) - K e^{-rT} \cdot N(d_2)
$$

$$
P = K e^{-rT} \cdot N(-d_2) - S \cdot N(-d_1)
$$

Donde:

$$
d_1 = \frac{\ln(S / K) + \left(r + \frac{1}{2}\sigma^2\right)T}{\sigma\sqrt{T}}
$$

$$
d_2 = d_1 - \sigma\sqrt{T}
$$

| Parámetro | Descripción |
| :--- | :--- |
| $S$ | Precio actual del activo subyacente (*Spot*). |
| $K$ | Precio de ejercicio (*Strike*). |
| $T$ | Tiempo hasta el vencimiento (en años). |
| $r$ | Tasa de interés libre de riesgo anualizada. |
| $\sigma$ | Volatilidad anualizada del activo. |

## ✨ Ventajas de la Herramienta

* **Análisis integral:** Combina gráficos de velas, indicadores de tendencia/volatilidad/impulso, valoración de derivados y Machine Learning en una sola pantalla.
* **Entrenamiento dinámico:** Se adapta en tiempo real a cualquier *ticker* de Yahoo Finance (acciones como `AAPL`, ETFs como `SPY` o criptomonedas como `BTC-USD`).
* **Arquitectura ligera:** Sin dependencias pesadas de análisis técnico y lista para despliegue gratuito en la nube.
* **Interfaz limpia y responsiva:** Modo oscuro, redimensionamiento automático y notificaciones no bloqueantes.

## 🚀 Instalación y Ejecución Local

### 1. Backend (Python / FastAPI)

```bash
git clone https://github.com/tu-usuario/quant-trading-platform.git
cd quant-trading-platform

python -m venv venv
.\venv\Scripts\activate   # Windows
# source venv/bin/activate # Linux/Mac

pip install -r requirements.txt
uvicorn main:app --reload
```

La documentación interactiva de la API quedará disponible en `http://127.0.0.1:8000/docs`.

### 2. Frontend (HTML / JS)

```bash
cd quant-frontend
npx serve
```

*(En entorno local, apunta `URL_BACKEND` en `app.js` a `http://127.0.0.1:8000/api/v1`)*.

> **Aviso Legal (*Disclaimer*):** Esta herramienta tiene fines estrictamente educativos y de análisis cuantitativo. Las proyecciones de Machine Learning y los cálculos teóricos no constituyen asesoramiento financiero ni garantía de rendimientos futuros.