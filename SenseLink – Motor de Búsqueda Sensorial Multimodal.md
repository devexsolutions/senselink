# SenseLink – Motor de Búsqueda Sensorial Multimodal

## Descripción

**SenseLink** es un proyecto desarrollado para la hackatón **“Piensa más allá del bot”** (Think Outside the Bot) organizada por Qdrant. Se trata de un **motor de búsqueda sensorial multimodal** que permite realizar consultas en una modalidad (texto, imagen o audio) y obtener resultados relevantes en **otras** modalidades, conectados por su significado, emoción o ambientación. Por ejemplo, si subes una imagen de un bosque frondoso, SenseLink puede responder con un fragmento de música ambiental relajante, una descripción poética del paisaje o incluso efectos sonoros naturales que evocan la misma atmósfera. El objetivo es demostrar el poder de la búsqueda por vectores más allá de los chatbots conversacionales tradicionales, explorando interacciones creativas y **multimodales** con la IA.

Este README presenta la visión general, características técnicas y guía de uso de SenseLink, enfatizando su enfoque innovador en **búsqueda semántica** a través de distintas modalidades sensoriales, cumpliendo con los requisitos de la hackatón (uso obligatorio de Qdrant, nada de interfaz tipo chatbot, código original y demo breve).

## Características

* **Búsqueda Multimodal**: Permite consultas por **texto**, **imagen** o **audio**. El usuario puede escribir una frase, subir una imagen o proporcionar un clip de audio, y el sistema interpretará su contenido semántico o emocional para buscar coincidencias relevantes.

* **Resultados Cruzados**: La respuesta puede presentarse en una modalidad distinta a la de la consulta. Por ejemplo, una consulta de imagen puede devolver un resultado de audio y texto; una consulta de audio puede devolver imágenes relacionadas y descripciones escritas, etc. SenseLink prioriza conexiones **emocionales y sensoriales** más que coincidencias literales.

* **Embeddings AI Multimodales**: Utiliza modelos de *machine learning* de última generación para convertir cada elemento (consulta o ítem de la base de datos) en un vector numérico en espacios semánticos comparables. En concreto, emplea **CLIP** para relacionar imágenes y texto en el mismo espacio vectorial (CLIP es un modelo revolucionario que entrena conjuntamente un codificador de texto y otro de imágenes para conectar dos modalidades[\[1\]](https://huggingface.co/learn/cookbook/en/faiss_with_hf_datasets_and_clip#:~:text=For%20this%20tutorial%2C%20we%20will,encoder%20to%20connect%20two%20modalities)), y modelos como **OpenAI Whisper** o **HuBERT** para el audio. Whisper, por ejemplo, es un potente modelo de reconocimiento de voz que transcribe audio a texto mediante una arquitectura *transformer* encoder-decoder (convierte el audio en embeddings y luego en texto)[\[2\]](https://about.illinoisstate.edu/scnayah/how-it-works/#:~:text=Whisper%20is%20a%20powerful%20speech,background%20noise%2C%20or%20technical%20language). Por su parte, HuBERT es un modelo auto-supervisado que permite obtener representaciones vectoriales significativas a partir de audio crudo, aplicando la arquitectura BERT al dominio de voz[\[3\]](https://www.geeksforgeeks.org/nlp/hubert-model/#:~:text=Since%20the%20introduction%20of%20the,HuBERT%20is%20based%20on%20it). Gracias a estos embeddings multimodales, SenseLink puede comparar *manzanas con naranjas* (p. ej., calcular similitud entre una imagen y un sonido) de forma matemática.

* **Búsqueda Vectorial con Qdrant**: Todos los embeddings se almacenan en **Qdrant**, una base de datos vectorial de alto rendimiento. Qdrant *“es un motor de búsqueda por similitud vectorial que ofrece un servicio listo para producción con una API conveniente para almacenar, buscar y gestionar vectores (y metadatos asociados)”*[\[4\]](https://qdrant.tech/documentation/overview/#:~:text=What%20is%20Qdrant%3F). Esto nos proporciona búsquedas de *nearest neighbors* rápidas y escalables, encontrando los contenidos más cercanos (semánticamente) al vector de la consulta en cuestión de milisegundos. SenseLink aprovecha filtros y *payloads* en Qdrant para separar por tipo de contenido y enriquecer los resultados con información descriptiva.

* **Interfaz Intuitiva**: Cuenta con un *frontend* web minimalista e intuitivo (implementado con Streamlit o Gradio) que permite interactuar fácilmente. El usuario puede:

* Escribir texto en un cuadro de búsqueda, o

* Subir una imagen (JPEG/PNG), o

* Subir un clip de audio (WAV/MP3)  
  y luego presionar un botón de **Buscar**. La interfaz muestra entonces los resultados encontrados en distintas tarjetas: si es texto, se visualiza en pantalla; si es una imagen, se muestra en miniatura; si es audio, se provee un reproductor para escucharlo. Todo de forma integrada y agradable para una experiencia de descubrimiento sensorial.

* **Enfoque Innovador (Más allá del Chatbot)**: Alineado con la temática de la hackatón, SenseLink explora una interacción con IA no conversacional. No existe un chatbot ni un flujo de pregunta-respuesta tradicional; en su lugar, ofrece una experiencia de búsqueda exploratoria y creativa. Esto abre la puerta a casos de uso como inspiración artística (encontrar música a partir de imágenes), aplicaciones educativas (relacionar descripciones textuales con ilustraciones y sonidos) o simplemente nuevas formas de **explorar bases de datos multimedia** por contenido *similar*.

* **Reproducibilidad con Docker**: Para facilitar la instalación y garantizar que el entorno de desarrollo/producción sea consistente, el proyecto incluye configuraciones para contenedores **Docker**. Se provee un archivo Dockerfile y docker-compose.yml que orquesta tanto el servicio de Qdrant como la aplicación web y backend de SenseLink. De este modo, cualquier persona (incluyendo los jurados técnicos) puede desplegar la solución localmente o en la nube con unos pocos comandos, asegurando que todo funcione igual que en nuestra máquina.

## Arquitectura

La arquitectura de SenseLink se compone de varios módulos clave, diseñados para trabajar juntos de manera eficiente:

1. **Modelos de Embedding Multimodal**: En el núcleo del sistema están los modelos de embeddings que transforman datos brutos en vectores numéricos comparables:

2. *Texto*: Se utiliza un modelo de lenguaje (por ejemplo, **Sentence-BERT** o el componente de texto de **CLIP**) para obtener embeddings semánticos de consultas de texto o descripciones textuales.

3. *Imagen*: Se emplea **CLIP** (modelo de OpenAI) para codificar imágenes en vectores. CLIP nos permite alinear imágenes con texto en el mismo espacio latente[\[1\]](https://huggingface.co/learn/cookbook/en/faiss_with_hf_datasets_and_clip#:~:text=For%20this%20tutorial%2C%20we%20will,encoder%20to%20connect%20two%20modalities), facilitando comparaciones imagen-texto.

4. *Audio*: Hay dos enfoques complementarios para manejar audio:

   1. **Transcripción**: Si el audio contiene habla o elementos reconocibles, se utiliza **Whisper** para transcribirlo a texto y luego se obtiene el embedding del texto resultante. Esto conecta el dominio de audio con el textual de forma efectiva.

   2. **Embeddings de audio**: Para capturar características sonoras (timbre, tono, ambiente) más allá de la transcripción, se utiliza un modelo como **HuBERT** o **Wav2Vec2** para extraer embeddings directos del waveform de audio. HuBERT, por ejemplo, aplica técnicas de BERT al audio para aprender representaciones auditivas ricas[\[3\]](https://www.geeksforgeeks.org/nlp/hubert-model/#:~:text=Since%20the%20introduction%20of%20the,HuBERT%20is%20based%20on%20it). Estos vectores permiten comparar audio con audio o incluso audio con texto/imágenes si dichos espacios se calibran adecuadamente. Cada modelo de embedding está pre-entrenado (usando *frameworks* de **Hugging Face/transformers** sobre **PyTorch**) y se integra en el backend de SenseLink para procesar las consultas y los datos indexados.

5. **Base de Datos Vectorial (Qdrant)**: Actúa como el **almacenamiento central** de todos los vectores generados. Se define al menos una **colección** en Qdrant para cada tipo de dato (p. ej., imagenes, textos, audios), o alternativamente una colección unificada con vectores de distinta procedencia utilizando *payloads* para distinguir modalidad. Cada elemento almacenado en Qdrant consta de:

6. Un **ID** único.

7. El **vector embedding** (una lista de, por ejemplo, 512 o 768 números en punto flotante) generado por el modelo correspondiente.

8. **Metadatos (payload)**: información adicional como el tipo de contenido (modalidad), quizás etiquetas o descriptores (por ejemplo, categoría "naturaleza", "urbano", emoción asociada, etc.), y la ruta o referencia al contenido original (URL de imagen/sonido, texto completo, autoría, etc.).

Qdrant permite almacenar y buscar estos vectores de forma eficiente usando métricas de similitud (cosine, dot product, etc.). Por ejemplo, cuando ingresa una consulta (digamos una imagen), se obtiene su embedding con CLIP y se realiza una búsqueda de *vecinos más cercanos* en la colección de **audio** y de **textos** para encontrar los ítems con vectores más similares. Gracias a la optimización de índices (HNSW) y a su API poderosa, Qdrant puede manejar estas búsquedas en tiempo real[\[5\]](https://qdrant.tech/documentation/overview/#:~:text=Vector%20databases%20are%20optimized%20for,three%20are%20fully%20supported%20Qdrant)[\[6\]](https://qdrant.tech/documentation/overview/#:~:text=1,to%20building%20a%20custom%20solution), incluso con miles de elementos en cada colección.

1. **Backend (Orquestación)**: El cerebro lógico de SenseLink es un backend en Python que orquesta las etapas de procesamiento:

2. Exposición de una **API** (por ejemplo mediante FastAPI o simplemente funciones llamadas desde el frontend Streamlit/Gradio) que recibe la entrada del usuario.

3. En función del tipo de entrada, dirige al modelo de embedding adecuado: texto → modelo textual, imagen → modelo CLIP, audio → pipeline de audio (transcribir \+ embeddear, y/o embeddear directamente).

4. Realiza consultas simultáneas o secuenciales a Qdrant: por ejemplo, tomar el vector de la consulta y buscar en colecciones de contenido de modalidad diferente. Los parámetros de búsqueda (número de resultados *k*, umbrales de similitud, filtros por etiquetas) son ajustables.

5. Procesa los resultados crudos devueltos por Qdrant (vectores e IDs) para recuperar los elementos originales o su representación utilizable: carga las imágenes desde disco/URL, prepara el texto para mostrar, o localiza el archivo de audio correspondiente para poder reproducirlo.

6. Puede aplicar una capa adicional de procesamiento si es necesario, p. ej., ordenar o filtrar resultados por diversidad de modalidades, o incluso generar contenido. *Nota:* SenseLink podría opcionalmente integrar un modelo generativo (ej. un **LLM** de texto como **Mistral** 7B) para *pulir* o *personalizar* ciertos resultados, como generar una descripción poética nueva inspirada en un resultado base. Sin embargo, cualquier uso de LLM se mantiene **no conversacional** y enfocado a enriquecer la presentación (respetando la regla de *no chatbots*).

7. **Frontend (Interfaz de Usuario)**: La capa visible al usuario. Para la demo se ha optado por una solución rápida con **Streamlit** (una app web Python) por su facilidad para prototipar interfaces interactivas, aunque también sería factible usar **Gradio** o una aplicación web personalizada con HTML/JS ligero. El frontend se conecta al backend/API:

8. Presenta una sencilla página con instrucciones y tres pestañas o botones para elegir el tipo de consulta (texto, imagen, audio).

9. Tras obtener la entrada del usuario, llama al backend para obtener resultados.

10. Muestra los resultados en una sección de **Resultados** con un diseño limpio: tarjetas o columnas separadas por modalidad. Cada resultado incluye quizás un título o etiqueta de qué es (p.ej. "Clip de Audio: Bosque lluvioso"), un componente multimedia (player de audio, imagen, o texto visible) y posiblemente una puntuación de similitud.

11. Permite realizar nuevas búsquedas fácilmente sin recargar la página, fomentando la experimentación (*¿Qué pasa si busco esta canción y obtengo imágenes?* etc.).

12. **Contenedorización y Deploy**: La aplicación está preparada para correr de forma aislada en contenedores Docker. Se define un contenedor para la base de datos Qdrant (usando la imagen oficial de Qdrant) y otro contenedor para la aplicación Python (que incluye modelos, backend y frontend). Estos contenedores se comunican a través de la red interna de Docker. Gracias a esta arquitectura, es sencillo desplegar SenseLink en cualquier entorno (una máquina local, un servidor cloud o incluso como servicio serverless) garantizando que todos los componentes trabajen sobre la misma configuración y versiones de dependencias.

Diagrama general de flujo (simplificado):

\[Usuario: consulta (texto/imagen/audio)\]  
          ↓  
\[Encoder adecuado (CLIP/Whisper/HuBERT)\] → vector\_Q  
          ↓  
\[Qdrant Vector DB\] \-- búsqueda vecinal \--\> {resultados\_vectors}  
          ↓                         (distancias de similitud)  
\[Backend arma resultados originales (texto/imagen/audio)\]  
          ↓  
\[Frontend presenta resultados al usuario en varias modalidades\]

*(Nota: las flechas múltiples indican procesos paralelos para buscar en varias colecciones de Qdrant a la vez.)*

## Stack Tecnológico

SenseLink aprovecha tecnologías modernas de IA y desarrollo web. A continuación, un resumen del stack tecnológico usado:

* **Qdrant 1.x** – Base de datos de vectores (*vector DB*) para almacenamiento y búsqueda de alta dimensión. Es el corazón del sistema de búsqueda por similitud[\[4\]](https://qdrant.tech/documentation/overview/#:~:text=What%20is%20Qdrant%3F).

* **Python 3.10+** – Lenguaje principal de desarrollo tanto para el backend como para scripting de machine learning.

* **Librerías de Machine Learning**:

* **PyTorch / HuggingFace Transformers** – Para cargar y ejecutar los modelos de embeddings (CLIP, Whisper, HuBERT, etc.) con aceleración por GPU si está disponible.

* **OpenAI CLIP** (vía HuggingFace) – Modelo vision-language para embeddings compartidos imagen-texto[\[1\]](https://huggingface.co/learn/cookbook/en/faiss_with_hf_datasets_and_clip#:~:text=For%20this%20tutorial%2C%20we%20will,encoder%20to%20connect%20two%20modalities).

* **OpenAI Whisper** – Modelo de transcripción de voz a texto multilingüe, útil para convertir audio en texto entendible[\[2\]](https://about.illinoisstate.edu/scnayah/how-it-works/#:~:text=Whisper%20is%20a%20powerful%20speech,background%20noise%2C%20or%20technical%20language).

* **Facebook HuBERT** – Modelo de representación de audio auto-supervisado, para extraer características de audio no supervisadas[\[3\]](https://www.geeksforgeeks.org/nlp/hubert-model/#:~:text=Since%20the%20introduction%20of%20the,HuBERT%20is%20based%20on%20it).

* (Opcional) **Mistral AI 7B** u otro modelo generativo de lenguaje – Para potencialmente generar textos descriptivos o resumir información sensorial, manteniendo la temática no-conversacional.

* **Frameworks Web**:

* **Streamlit 1.x** – Utilizado para crear rápidamente el dashboard web interactivo. Simplifica la carga de archivos por parte del usuario y la visualización de multimedia sin tener que escribir HTML/JS manualmente.

* *(Alternativa no implementada: Gradio)* – Gradio podría ser empleado de forma similar para interfaz, dado su buen soporte para demos de audio/imagen, pero finalmente optamos por Streamlit por familiaridad.

* **Docker & Docker Compose**:

* Se utiliza Docker para encapsular tanto la aplicación Python (incluyendo todas las dependencias y modelos necesarios) como la instancia de Qdrant.

* **Docker Compose** facilita levantar ambos servicios con un simple comando, configurando la red y volúmenes adecuados (por ejemplo, mapeando un volumen local para persistir la base de datos de Qdrant si se desea).

* La imagen de Qdrant (oficial) y una imagen propia para SenseLink aseguran reproducibilidad: cualquier evaluador puede clonar el repo y ejecutarlo sin pelear con instalaciones manuales.

* **Otros**:

* **librosa / pydub** (Python) – Posibles librerías auxiliares para preprocesamiento de audio (por ejemplo, convertir a mono, normalizar sampling rate antes de pasar a Whisper/HuBERT).

* **Pillow / OpenCV** – Para preprocesamiento de imágenes (redimensionar, formatear) antes de embedding.

* **FastAPI** (si se hubiese separado el backend de la interfaz) – En caso de exponer endpoints REST para búsqueda; aunque en la implementación actual Streamlit maneja la interacción directamente en el mismo proceso.

* **Git** – Control de versiones del código fuente, y GitHub para hospedar el repositorio del proyecto como requería la hackatón.

## Cómo Usar

A continuación se describe cómo interactuar con SenseLink una vez que la aplicación está en funcionamiento. La experiencia de usuario ha sido diseñada para ser sencilla y directa:

1. **Lanzar la Aplicación**: Una vez desplegada (ver sección de Instalación abajo), la interfaz web de SenseLink estará accesible en tu navegador (por defecto en http://localhost:8501 si usas Streamlit local, o la URL/puerto que hayas configurado). Verás la página principal con el título *SenseLink* y subtítulo explicativo.

2. **Elegir Tipo de Consulta**: En la interfaz encontrarás opciones para realizar una búsqueda por:

3. **Texto**: un campo de texto donde puedes escribir cualquier frase, palabra clave o descripción. Por ejemplo: *"atardecer tranquilo en la playa"*.

4. **Imagen**: un botón o área para arrastrar/seleccionar un archivo de imagen desde tu dispositivo.

5. **Audio**: un botón para subir un archivo de audio (clip corto en formato WAV, MP3, etc.). *(En Streamlit, la aplicación detecta automáticamente el tipo de input que proporcionas: hay un widget de texto y otro de file upload con restricción de tipo de archivo a imágenes o audio, respectivamente.)*

6. **Iniciar Búsqueda**: Tras introducir el texto o seleccionar un fichero, simplemente haz clic en el botón **Buscar**. En ese momento, el cliente envía la consulta al backend:

7. Si es texto, se toma el contenido escrito.

8. Si es imagen, el archivo se lee (usando PIL/OpenCV) y se prepara para embedding.

9. Si es audio, el archivo se carga (usando librosa/pydub) y se decodifica a un tensor de audio. Luego el sistema procesa la consulta como describimos en la arquitectura: obtiene su embedding y consulta la base vectorial.

10. **Ver Resultados**: En unos instantes, la sección de **Resultados** se poblará con los ítems más relevantes encontrados:

11. **Resultados de Audio**: Si la búsqueda encuentra audio(s) relacionado(s), aparecerá un reproductor de audio con controles (*play/pausa*) y un breve texto descriptivo (p. ej., "Sonido ambiente de bosque lluvioso, 45s").

12. **Resultados de Imagen**: Si se encontraron imágenes relevantes (por ejemplo, una foto que transmite sentimientos similares al texto consultado), se mostrarán en miniatura o tamaño adaptativo. Se puede hacer clic para ampliarlas si la interfaz lo permite.

13. **Resultados de Texto**: Si hay texto relacionado (por ejemplo, un poema, cita o descripción almacenada que coincide sensorialmente), se mostrará en un recuadro con formato de párrafo. Podría incluir el título o autor si está en los metadatos.

14. *Multimodalidad*: Habitualmente SenseLink trata de devolver al menos un resultado en una modalidad distinta a la de la consulta para cumplir la promesa de experiencia cruzada. No obstante, también puede listar varios resultados de diferentes modalidades (por ejemplo, 2 imágenes y 1 audio para una consulta de texto) si todos son útiles.

15. **Interpretar y Explorar**: Ahora el usuario puede disfrutar de una exploración única:

16. Si buscaste por imagen, puedes **escuchar** cómo suena esa imagen en forma de música o ambiente, o leer interpretaciones literarias de la escena.

17. Si buscaste por audio, puedes **ver** imágenes que corresponderían a ese sonido o leer descripciones que lo traducen a palabras.

18. Si buscaste por texto, puedes **ver** y **oír** ese texto, es decir, encontrar imágenes alusivas y melodías/sonidos que encajen con la atmósfera descrita. Esta es la esencia sensorial de SenseLink: ligar tus sentidos en la búsqueda. Si los resultados no son satisfactorios o tienes curiosidad por otra consulta, simplemente modifica tu entrada o prueba otra modalidad.

19. **Iteración**: La interfaz permite hacer nuevas búsquedas fácilmente. Prueba con distintos tipos de inputs. Un flujo posible es: subir una imagen → obtener un sonido → luego copiar ese sonido como nueva consulta (si fuera posible, aunque actualmente la app no toma directamente un resultado como nueva entrada, puedes guardar el archivo y re-subirlo) → ver a dónde lleva, etc. Las combinaciones son ilimitadas.

20. **Detener la App**: Si estás ejecutando localmente y deseas parar la aplicación, puedes detener el proceso de Streamlit (Ctrl+C en la terminal) y bajar los contenedores Docker si estaban en ejecución (docker compose down). La base de datos Qdrant conservará los datos almacenados si se configuró un volumen persistente.

## Instalación

Para configurar y ejecutar SenseLink en tu propio entorno, sigue estos pasos. Hay dos métodos principales: **usando Docker** (recomendado para asegurar reproducibilidad) o instalando manualmente en tu sistema local. Antes de comenzar, asegúrate de tener los requisitos mínimos de hardware (se recomienda GPU NVIDIA para acelerar embeddings, pero funciona en CPU a menor velocidad) y unos pocos GB de espacio para los modelos y datos.

### Opción 1: Uso de Docker (recomendado)

1. **Clonar el repositorio**:

* git clone https://github.com/tu-usuario/SenseLink.git  
  cd SenseLink

2. **Configurar variables (opcional)**: En el archivo docker-compose.yml o en un .env puedes ajustar algunos parámetros:

3. Puerto en el que se expondrá la aplicación (por defecto 8501).

4. Versión de la imagen de Qdrant a usar (por defecto la última estable).

5. Rutas de volúmenes si quieres persistir datos (p. ej., mapear ./qdrant\_storage local a /qdrant/storage en el contenedor).

6. (Opcional) RUTA o URL de modelos grandes si prefieres montarlos desde host para no descargarlos cada vez.

7. **Construir y desplegar contenedores**:  
   Ejecuta Docker Compose para levantar todo el stack:

* docker-compose up \--build

* Esto descargará la imagen de Qdrant y construirá la imagen de SenseLink (instalando las dependencias en un contenedor basado en Python slim). Luego iniciará:

8. Un contenedor qdrant corriendo el servicio en localhost:6333 (puerto interno utilizado por la API de Qdrant).

9. Un contenedor senselink-app corriendo el backend \+ frontend. Streamlit por defecto estará escuchando en el puerto 8501 del contenedor, mapeado al mismo puerto en tu host.

10. **Verificar la inicialización**: La primera vez, puede tardar unos minutos en arrancar, ya que descargará modelos de HuggingFace (CLIP, Whisper, etc.) dentro del contenedor. Los *logs* de la consola mostrarán mensajes de descarga y finalmente algo como "Running on local URL: http://0.0.0.0:8501". En ese punto, la aplicación está lista.

11. **Acceder a la aplicación**: Abre tu navegador web en http://localhost:8501 (o la dirección/puerto que hayas configurado). Deberías ver la interfaz de SenseLink cargada. ¡Listo, puedes empezar a probar las búsquedas\! Si Docker está en otro host (p. ej., un servidor remoto), sustituye localhost por la IP/hostname correspondiente.

*(Para detener y limpiar los contenedores, usa Ctrl+C en la terminal donde corre Compose y luego docker-compose down.)*

### Opción 2: Instalación manual (entorno local)

Si prefieres ejecutar sin Docker (por ejemplo, durante desarrollo activo), puedes instalar manualmente. Asumiendo que ya tienes Python instalado en tu sistema:

1. **Clonar el repositorio** (igual que arriba) y entra en el directorio.

2. **Crear un entorno virtual** (opcional pero recomendado):

* python3 \-m venv venv  
  source venv/bin/activate

3. **Instalar dependencias**:

* pip install \-r requirements.txt

* (El archivo requirements.txt incluye librerías como qdrant-client, streamlit, transformers, etc. Necesitarás además tener instaladas las dependencias del sistema para algunas librerías de audio como pyaudio, ffmpeg para manejar ciertos formatos, etc.)

4. **Iniciar Qdrant**: Puedes usar Docker solo para Qdrant si quieres simplicidad:

* docker run \-p 6333:6333 \-d qdrant/qdrant

* Esto levanta Qdrant en background. Alternativamente, instala Qdrant localmente o utiliza la versión cloud gratuita de Qdrant (actualizando la URL en la configuración de cliente).

5. **Configurar modelos**: La primera vez que ejecutes, los modelos pre-entrenados se descargarán automáticamente. Si quieres acelerar esto, puedes manualmente descargar los pesos de CLIP, Whisper, etc., o indicar rutas locales en las variables de entorno. Por defecto se usan:

6. openai/clip-vit-base-patch16 para CLIP imagen-texto,

7. openai/whisper-base (o small, dependiendo de un balance entre velocidad/precisión) para transcripciones,

8. facebook/hubert-base-ls960 (por ejemplo) para embeddings de audio.  
   Asegúrate de tener suficiente espacio en disco (\~500MB a 1GB para todos).

9. **Ejecutar la aplicación**:

* streamlit run app.py \--server.port 8501

* (Suponiendo que el script principal de Streamlit se llama app.py; ajustar si es distinto). Esto iniciará el servidor web local. También puedes ejecutar el backend por separado si estuviera desacoplado.

10. **Acceder**: Igual que con Docker, entra a http://localhost:8501 en tu navegador para usar la aplicación.

Ten en cuenta que en modo manual, necesitarás mantener corriendo por tu cuenta tanto Qdrant (paso 4\) como la app (paso 6). La ventaja es que puedes modificar el código y ver cambios rápidamente en Streamlit.

## Demo

Para ilustrar el funcionamiento de SenseLink, se ha preparado una **demo en vídeo de 1 minuto** (requerida por la hackatón). *(Ver enlace adjunto o en la sección de Releases del repositorio.)* En el vídeo demostrativo verás por ejemplo:

* Se carga una imagen de entrada mostrando un **bosque nevado al amanecer**. La aplicación procesa la imagen y en pocos segundos entrega:

* Un **clip de audio** de fondo ambiental con cantos de pájaros y crujidos de ramas sobre la nieve, transportándote acústicamente al escenario del bosque.

* Un **fragmento de texto poético** que describe la escena: *"El alba tiñe de plata el silencio del bosque, donde cada copo cayendo susurra calma..."*. Este texto fue recuperado de nuestro índice vectorial de descripciones literarias, elegido por su cercanía temática y sensorial a la imagen.

* (Opcional) Una **imagen adicional** de un amanecer invernal, sugerida por similitud visual, para reforzar la atmósfera (en este caso la consulta era imagen, así que mostrar otra imagen es secundario, pero podría darse).

* En otro ejemplo del video, se utiliza un **clip de audio** de olas y gaviotas (mar) como consulta. SenseLink responde con:

* Una **fotografía** de un atardecer en la playa con gaviotas volando, altamente relevante al ambiente sonoro proporcionado.

* Un **texto breve** estilo haiku que refleja la sensación de la brisa marina y la puesta de sol, encontrado entre nuestras referencias textuales.

* Finalmente, se muestra una búsqueda por **texto**: el usuario introduce *"noche lluviosa en ciudad, nostalgia"*. Como resultados se obtienen:

* Un **fondo sonoro** de lluvia golpeando ventanas y lejanos ruidos de ciudad nocturna.

* Una **imagen** de una calle urbana bajo la lluvia nocturna, con luces desenfocadas de faroles que evocan soledad.

Estos casos de uso demuestran cómo SenseLink conecta **sentidos y datos**: del texto a la imagen, de la imagen al sonido, del sonido a las palabras, en un círculo de creatividad potenciado por IA y búsqueda por vectores. La demo pretende inspirar sobre las posibilidades de las búsquedas multimodales.

¡Esperamos que SenseLink muestre el potencial de pensar más allá del bot y aprovechar la búsqueda vectorial para crear experiencias únicas y envolventes\! 🚀

*(Nota: Todo el código de SenseLink ha sido desarrollado durante el periodo de la hackatón, cumpliendo con la regla de originalidad. Consulte el repositorio para más detalles técnicos, código fuente y pruebas adicionales. Se adjuntan también screenshots en la carpeta docs/ para referencia rápida.)*

---

[\[1\]](https://huggingface.co/learn/cookbook/en/faiss_with_hf_datasets_and_clip#:~:text=For%20this%20tutorial%2C%20we%20will,encoder%20to%20connect%20two%20modalities) Embedding multimodal data for similarity search using transformers, datasets and FAISS \- Hugging Face Open-Source AI Cookbook

[https://huggingface.co/learn/cookbook/en/faiss\_with\_hf\_datasets\_and\_clip](https://huggingface.co/learn/cookbook/en/faiss_with_hf_datasets_and_clip)

[\[2\]](https://about.illinoisstate.edu/scnayah/how-it-works/#:~:text=Whisper%20is%20a%20powerful%20speech,background%20noise%2C%20or%20technical%20language) OpenAI Whisper – Shaun Nayahangan's 152 Site

[https://about.illinoisstate.edu/scnayah/how-it-works/](https://about.illinoisstate.edu/scnayah/how-it-works/)

[\[3\]](https://www.geeksforgeeks.org/nlp/hubert-model/#:~:text=Since%20the%20introduction%20of%20the,HuBERT%20is%20based%20on%20it) HuBERT Model \- GeeksforGeeks

[https://www.geeksforgeeks.org/nlp/hubert-model/](https://www.geeksforgeeks.org/nlp/hubert-model/)

[\[4\]](https://qdrant.tech/documentation/overview/#:~:text=What%20is%20Qdrant%3F) [\[5\]](https://qdrant.tech/documentation/overview/#:~:text=Vector%20databases%20are%20optimized%20for,three%20are%20fully%20supported%20Qdrant) [\[6\]](https://qdrant.tech/documentation/overview/#:~:text=1,to%20building%20a%20custom%20solution) What is Qdrant? \- Qdrant

[https://qdrant.tech/documentation/overview/](https://qdrant.tech/documentation/overview/)