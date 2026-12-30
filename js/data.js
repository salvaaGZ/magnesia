/* Biblioteca de ejercicios de Magnesia. Textos propios.
   Formato: id|nombre|equipo|músculo principal|secundarios|tipo|patrón
   tipo: wr peso+reps · r reps · bw lastre+reps · as asistido+reps · t tiempo · wt peso+tiempo · dt distancia+tiempo · wd peso+distancia */
(function (root) {
  const MUSCLES = {
    pecho: 'Pecho', dorsal: 'Dorsales', espalda: 'Espalda alta', trapecio: 'Trapecio', lumbar: 'Lumbar',
    hombro: 'Hombros', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazos', abdomen: 'Abdominales',
    cuadriceps: 'Cuádriceps', isquios: 'Isquios', gluteo: 'Glúteos', gemelo: 'Gemelos', aductor: 'Aductores',
    abductor: 'Abductores', cuello: 'Cuello', cardio: 'Cardio', cuerpo: 'Cuerpo completo'
  };
  const EQUIP = {
    barra: 'Barra', mancuerna: 'Mancuerna', maquina: 'Máquina', polea: 'Polea', smith: 'Multipower',
    corporal: 'Peso corporal', kettlebell: 'Kettlebell', banda: 'Banda elástica', disco: 'Disco', otro: 'Otro'
  };
  const TYPES = {
    wr: 'Peso y repeticiones', r: 'Solo repeticiones', bw: 'Peso corporal con lastre', as: 'Peso corporal asistido',
    t: 'Duración', wt: 'Peso y duración', dt: 'Distancia y duración', wd: 'Peso y distancia'
  };
  const RAW = `
press_banca|Press de banca|barra|pecho|triceps,hombro|wr|empujeH
press_banca_manc|Press de banca|mancuerna|pecho|triceps,hombro|wr|empujeH
press_banca_smith|Press de banca|smith|pecho|triceps,hombro|wr|empujeH
press_banca_cerrado|Press de banca agarre cerrado|barra|triceps|pecho,hombro|wr|empujeH
press_inclinado|Press de banca inclinado|barra|pecho|hombro,triceps|wr|empujeH
press_inclinado_manc|Press de banca inclinado|mancuerna|pecho|hombro,triceps|wr|empujeH
press_inclinado_smith|Press de banca inclinado|smith|pecho|hombro,triceps|wr|empujeH
press_declinado|Press de banca declinado|barra|pecho|triceps|wr|empujeH
press_pecho_maq|Press de pecho sentado|maquina|pecho|triceps,hombro|wr|empujeH
press_pecho_inc_maq|Press de pecho inclinado|maquina|pecho|hombro,triceps|wr|empujeH
press_declinado_maq|Press de pecho declinado|maquina|pecho|triceps|wr|empujeH
press_pecho_polea|Press de pecho|polea|pecho|triceps,hombro|wr|empujeH
press_suelo|Press en el suelo|mancuerna|pecho|triceps|wr|empujeH
flexion|Flexiones|corporal|pecho|triceps,hombro,abdomen|r|empujeH
flexion_lastre|Flexiones con lastre|disco|pecho|triceps,hombro|bw|empujeH
flexion_inclinada|Flexiones con manos elevadas|corporal|pecho|triceps|r|empujeH
flexion_diamante|Flexiones diamante|corporal|triceps|pecho|r|empujeH
flexion_banda|Flexiones con banda|banda|pecho|triceps,hombro|r|empujeH
apertura_manc|Aperturas en banco plano|mancuerna|pecho|hombro|wr|apertura
apertura_inc_manc|Aperturas en banco inclinado|mancuerna|pecho|hombro|wr|apertura
apertura_maq|Aperturas en contractora|maquina|pecho|hombro|wr|apertura
cruce_polea|Cruce de poleas|polea|pecho|hombro|wr|apertura
cruce_polea_bajo|Cruce de poleas de abajo arriba|polea|pecho|hombro|wr|apertura
pullover_manc|Pullover|mancuerna|pecho|dorsal|wr|pullover
fondos_pecho|Fondos para pecho|corporal|pecho|triceps,hombro|bw|fondo
fondos|Fondos en paralelas|corporal|triceps|pecho,hombro|bw|fondo
fondos_asistidos|Fondos asistidos|maquina|triceps|pecho,hombro|as|fondo
fondos_banco|Fondos en banco|corporal|triceps|pecho|r|fondo
press_militar|Press militar de pie|barra|hombro|triceps,abdomen|wr|empujeV
press_hombro_barra|Press de hombros sentado|barra|hombro|triceps|wr|empujeV
press_hombro_manc|Press de hombros|mancuerna|hombro|triceps|wr|empujeV
press_hombro_maq|Press de hombros|maquina|hombro|triceps|wr|empujeV
press_hombro_discos|Press de hombros con discos (máquina)|maquina|hombro|triceps|wr|empujeV
press_hombro_smith|Press de hombros|smith|hombro|triceps|wr|empujeV
press_arnold|Press Arnold|mancuerna|hombro|triceps|wr|empujeV
press_kettlebell|Press de hombro a una mano|kettlebell|hombro|triceps,abdomen|wr|empujeV
press_banda|Press de hombros|banda|hombro|triceps|r|empujeV
push_press|Push press|barra|hombro|triceps,cuadriceps|wr|empujeV
landmine_press|Press landmine|barra|hombro|pecho,triceps|wr|empujeV
flexion_pica|Flexiones en pica|corporal|hombro|triceps|r|empujeV
pino|Flexiones haciendo el pino|corporal|hombro|triceps|r|empujeV
lateral_manc|Elevaciones laterales|mancuerna|hombro||wr|lateral
lateral_sentado|Elevaciones laterales sentado|mancuerna|hombro||wr|lateral
lateral_polea|Elevaciones laterales|polea|hombro||wr|lateral
lateral_maq|Elevaciones laterales|maquina|hombro||wr|lateral
lateral_banda|Elevaciones laterales|banda|hombro||r|lateral
frontal_manc|Elevaciones frontales|mancuerna|hombro||wr|lateral
frontal_barra|Elevaciones frontales|barra|hombro||wr|lateral
frontal_polea|Elevaciones frontales|polea|hombro||wr|lateral
frontal_disco|Elevación frontal con disco|disco|hombro||wr|lateral
posterior_manc|Pájaros|mancuerna|hombro|espalda|wr|posterior
posterior_maq|Vuelos posteriores|maquina|hombro|espalda|wr|posterior
posterior_polea|Vuelos posteriores|polea|hombro|espalda|wr|posterior
face_pull|Face pull|polea|hombro|espalda,trapecio|wr|posterior
aparta_banda|Aperturas de banda al pecho|banda|hombro|espalda|r|posterior
remo_menton|Remo al mentón|barra|hombro|trapecio|wr|encogimiento
dominada|Dominadas|corporal|dorsal|biceps,espalda|bw|traccionV
dominada_supina|Dominadas supinas|corporal|dorsal|biceps|bw|traccionV
dominada_neutra|Dominadas agarre neutro|corporal|dorsal|biceps|bw|traccionV
dominada_asistida|Dominadas asistidas|maquina|dorsal|biceps|as|traccionV
dominada_banda|Dominadas con banda|banda|dorsal|biceps|r|traccionV
jalon|Jalón al pecho|polea|dorsal|biceps,espalda|wr|traccionV
jalon_cerrado|Jalón al pecho agarre cerrado|polea|dorsal|biceps|wr|traccionV
jalon_supino|Jalón al pecho supino|polea|dorsal|biceps|wr|traccionV
jalon_maq|Jalón al pecho|maquina|dorsal|biceps|wr|traccionV
jalon_unilateral|Jalón a un brazo|polea|dorsal|biceps|wr|traccionV
jalon_banda|Jalón con banda|banda|dorsal|biceps|r|traccionV
jalon_recto|Jalón de brazos rectos|polea|dorsal|triceps|wr|pullover
muscle_up|Muscle up|corporal|dorsal|pecho,triceps,biceps|bw|traccionV
remo_barra|Remo inclinado|barra|espalda|dorsal,biceps,lumbar|wr|traccionH
remo_pendlay|Remo Pendlay|barra|espalda|dorsal,biceps,lumbar|wr|traccionH
remo_manc|Remo a una mano|mancuerna|dorsal|espalda,biceps|wr|traccionH
remo_pecho_apoyado|Remo con pecho apoyado|mancuerna|espalda|dorsal,biceps|wr|traccionH
remo_inclinado_manc|Remo inclinado|mancuerna|espalda|dorsal,biceps,lumbar|wr|traccionH
remo_t|Remo en T|barra|espalda|dorsal,biceps|wr|traccionH
remo_t_maq|Remo en T con apoyo|maquina|espalda|dorsal,biceps|wr|traccionH
remo_polea|Remo sentado en polea|polea|espalda|dorsal,biceps|wr|traccionH
remo_polea_uni|Remo a un brazo|polea|dorsal|espalda,biceps|wr|traccionH
remo_maq|Remo sentado|maquina|espalda|dorsal,biceps|wr|traccionH
remo_iso|Remo con brazos independientes|maquina|espalda|dorsal,biceps|wr|traccionH
remo_invertido|Remo invertido|corporal|espalda|dorsal,biceps|r|traccionH
remo_banda|Remo con banda|banda|espalda|dorsal,biceps|r|traccionH
remo_kettlebell|Remo con kettlebell|kettlebell|dorsal|espalda,biceps|wr|traccionH
encogimiento_barra|Encogimientos|barra|trapecio|antebrazo|wr|encogimiento
encogimiento_manc|Encogimientos|mancuerna|trapecio|antebrazo|wr|encogimiento
encogimiento_maq|Encogimientos|maquina|trapecio||wr|encogimiento
curl_barra|Curl de bíceps|barra|biceps|antebrazo|wr|curl
curl_ez|Curl con barra Z|barra|biceps|antebrazo|wr|curl
curl_manc|Curl de bíceps|mancuerna|biceps|antebrazo|wr|curl
curl_martillo|Curl martillo|mancuerna|biceps|antebrazo|wr|curl
curl_martillo_cruzado|Curl martillo cruzado|mancuerna|biceps|antebrazo|wr|curl
curl_martillo_polea|Curl martillo con cuerda|polea|biceps|antebrazo|wr|curl
curl_inclinado|Curl en banco inclinado|mancuerna|biceps|antebrazo|wr|curl
curl_predicador|Curl predicador|barra|biceps||wr|curl
curl_predicador_manc|Curl predicador|mancuerna|biceps||wr|curl
curl_predicador_maq|Curl predicador|maquina|biceps||wr|curl
curl_polea|Curl de bíceps|polea|biceps|antebrazo|wr|curl
curl_bayesiano|Curl de espaldas a la polea|polea|biceps||wr|curl
curl_concentrado|Curl concentrado|mancuerna|biceps||wr|curl
curl_arana|Curl araña|mancuerna|biceps||wr|curl
curl_banda|Curl de bíceps|banda|biceps|antebrazo|r|curl
curl_inverso|Curl inverso|barra|antebrazo|biceps|wr|curl
curl_muneca|Curl de muñeca|barra|antebrazo||wr|muneca
ext_muneca|Extensión de muñeca|barra|antebrazo||wr|muneca
colgarse|Colgarse de la barra|corporal|antebrazo|dorsal|t|isometrico
ext_triceps_cuerda|Extensión de tríceps con cuerda|polea|triceps||wr|extTriceps
ext_triceps_barra|Extensión de tríceps con barra|polea|triceps||wr|extTriceps
ext_triceps_uni|Extensión de tríceps a un brazo|polea|triceps||wr|extTriceps
ext_triceps_cabeza|Extensión sobre la cabeza|polea|triceps||wr|extTriceps
ext_triceps_manc|Extensión sobre la cabeza|mancuerna|triceps||wr|extTriceps
press_frances|Press francés|barra|triceps||wr|extTriceps
press_frances_manc|Press francés|mancuerna|triceps||wr|extTriceps
patada_triceps|Patada de tríceps|mancuerna|triceps||wr|extTriceps
ext_triceps_maq|Extensión de tríceps|maquina|triceps||wr|extTriceps
ext_triceps_banda|Extensión de tríceps|banda|triceps||r|extTriceps
sentadilla|Sentadilla trasera|barra|cuadriceps|gluteo,isquios,lumbar|wr|sentadilla
sentadilla_frontal|Sentadilla frontal|barra|cuadriceps|gluteo,abdomen|wr|sentadilla
sentadilla_smith|Sentadilla|smith|cuadriceps|gluteo|wr|sentadilla
sentadilla_goblet|Sentadilla goblet|mancuerna|cuadriceps|gluteo,abdomen|wr|sentadilla
sentadilla_kettlebell|Sentadilla goblet|kettlebell|cuadriceps|gluteo,abdomen|wr|sentadilla
sentadilla_corporal|Sentadilla sin peso|corporal|cuadriceps|gluteo|r|sentadilla
sentadilla_banda|Sentadilla con banda|banda|cuadriceps|gluteo|r|sentadilla
sentadilla_pistol|Sentadilla a una pierna|corporal|cuadriceps|gluteo|r|sentadilla
hack|Sentadilla hack|maquina|cuadriceps|gluteo|wr|sentadilla
pendulo|Sentadilla péndulo|maquina|cuadriceps|gluteo|wr|sentadilla
prensa|Prensa de piernas|maquina|cuadriceps|gluteo,isquios|wr|sentadilla
prensa_uni|Prensa a una pierna|maquina|cuadriceps|gluteo,isquios|wr|sentadilla
prensa_horizontal|Prensa horizontal|maquina|cuadriceps|gluteo|wr|sentadilla
sentadilla_caja|Sentadilla a caja|barra|cuadriceps|gluteo,isquios|wr|sentadilla
bulgara|Sentadilla búlgara|mancuerna|cuadriceps|gluteo|wr|zancada
bulgara_corporal|Sentadilla búlgara|corporal|cuadriceps|gluteo|r|zancada
zancada_manc|Zancadas|mancuerna|cuadriceps|gluteo,isquios|wr|zancada
zancada_barra|Zancadas|barra|cuadriceps|gluteo,isquios|wr|zancada
zancada_andando|Zancadas caminando|mancuerna|cuadriceps|gluteo,isquios|wr|zancada
zancada_corporal|Zancadas|corporal|cuadriceps|gluteo|r|zancada
subida_cajon|Subida al cajón|mancuerna|cuadriceps|gluteo|wr|zancada
ext_cuadriceps|Extensión de piernas|maquina|cuadriceps||wr|extRodilla
sissy|Sentadilla sissy|corporal|cuadriceps||r|extRodilla
peso_muerto|Peso muerto|barra|gluteo|isquios,lumbar,trapecio|wr|bisagra
rack_pull|Rack pull|barra|espalda|trapecio,gluteo,lumbar|wr|bisagra
peso_muerto_sumo|Peso muerto sumo|barra|gluteo|cuadriceps,aductor,lumbar|wr|bisagra
peso_muerto_hex|Peso muerto con barra hexagonal|barra|gluteo|cuadriceps,isquios,trapecio|wr|bisagra
rumano|Peso muerto rumano|barra|isquios|gluteo,lumbar|wr|bisagra
rumano_manc|Peso muerto rumano|mancuerna|isquios|gluteo,lumbar|wr|bisagra
rumano_uni|Peso muerto a una pierna|mancuerna|isquios|gluteo|wr|bisagra
rumano_kettlebell|Peso muerto|kettlebell|gluteo|isquios,lumbar|wr|bisagra
bisagra_banda|Buenos días con banda|banda|isquios|gluteo,lumbar|r|bisagra
buenos_dias|Buenos días|barra|isquios|lumbar,gluteo|wr|bisagra
hiperextension|Extensión lumbar en banco|corporal|lumbar|gluteo,isquios|bw|bisagra
swing|Swing|kettlebell|gluteo|isquios,lumbar,hombro|wr|bisagra
hip_thrust|Hip thrust|barra|gluteo|isquios|wr|puente
hip_thrust_maq|Hip thrust|maquina|gluteo|isquios|wr|puente
hip_thrust_manc|Hip thrust|mancuerna|gluteo|isquios|wr|puente
puente_gluteo|Puente de glúteo|corporal|gluteo|isquios|r|puente
puente_banda|Puente de glúteo con banda|banda|gluteo|isquios,abductor|r|puente
patada_gluteo|Patada de glúteo|polea|gluteo|isquios|wr|puente
patada_gluteo_maq|Patada de glúteo|maquina|gluteo|isquios|wr|puente
pull_through|Pull through|polea|gluteo|isquios|wr|puente
curl_femoral_tumbado|Curl femoral tumbado|maquina|isquios|gemelo|wr|curlFemoral
curl_femoral_sentado|Curl femoral sentado|maquina|isquios|gemelo|wr|curlFemoral
curl_nordico|Curl nórdico|corporal|isquios||r|curlFemoral
curl_femoral_manc|Curl femoral tumbado|mancuerna|isquios||wr|curlFemoral
curl_femoral_desliz|Curl femoral deslizante|corporal|isquios|gluteo|r|curlFemoral
abduccion_maq|Abducción de cadera|maquina|abductor|gluteo|wr|cadera
abduccion_banda|Abducción de cadera|banda|abductor|gluteo|r|cadera
aduccion_maq|Aducción de cadera|maquina|aductor||wr|cadera
copenhague|Plancha Copenhague|corporal|aductor|abdomen|t|isometrico
gemelo_pie|Elevación de talones de pie|maquina|gemelo||wr|gemelo
gemelo_smith|Elevación de talones de pie|smith|gemelo||wr|gemelo
gemelo_sentado|Elevación de talones sentado|maquina|gemelo||wr|gemelo
gemelo_prensa|Elevación de talones en prensa|maquina|gemelo||wr|gemelo
gemelo_manc|Elevación de talones|mancuerna|gemelo||wr|gemelo
gemelo_corporal|Elevación de talones a una pierna|corporal|gemelo||r|gemelo
crunch|Encogimiento abdominal|corporal|abdomen||r|abdomen
crunch_polea|Encogimiento abdominal|polea|abdomen||wr|abdomen
crunch_maq|Encogimiento abdominal|maquina|abdomen||wr|abdomen
elev_piernas|Elevación de piernas colgado|corporal|abdomen|antebrazo|r|abdomen
elev_rodillas|Elevación de rodillas colgado|corporal|abdomen||r|abdomen
elev_piernas_suelo|Elevación de piernas tumbado|corporal|abdomen||r|abdomen
rueda|Rueda abdominal|otro|abdomen|dorsal|r|abdomen
giro_ruso|Giro ruso|disco|abdomen||wr|abdomen
bicicleta_abd|Encogimiento en bicicleta|corporal|abdomen||r|abdomen
lenador|Leñador|polea|abdomen|hombro|wr|abdomen
pallof|Press Pallof|polea|abdomen||wr|abdomen
bicho_muerto|Bicho muerto|corporal|abdomen|lumbar|r|abdomen
plancha|Plancha|corporal|abdomen|hombro|t|isometrico
plancha_lateral|Plancha lateral|corporal|abdomen|abductor|t|isometrico
plancha_lastre|Plancha con lastre|disco|abdomen||wt|isometrico
hueco|Posición hueca|corporal|abdomen||t|isometrico
sentadilla_pared|Sentadilla isométrica en pared|corporal|cuadriceps||t|isometrico
superman|Superman|corporal|lumbar|gluteo|r|bisagra
cargada|Cargada de potencia|barra|cuerpo|cuadriceps,gluteo,trapecio|wr|olimpico
cargada_envion|Dos tiempos|barra|cuerpo|cuadriceps,hombro,gluteo|wr|olimpico
arrancada|Arrancada|barra|cuerpo|cuadriceps,hombro,gluteo|wr|olimpico
thruster|Thruster|barra|cuerpo|cuadriceps,hombro|wr|olimpico
levantada_turca|Levantada turca|kettlebell|cuerpo|hombro,abdomen|wr|olimpico
burpee|Burpees|corporal|cuerpo|pecho,cuadriceps|r|cardio
paseo_granjero|Paseo del granjero|mancuerna|antebrazo|trapecio,abdomen|wd|carga
trineo|Empuje de trineo|otro|cuadriceps|gluteo|wd|carga
paseo_saco|Zancadas con saco|otro|cuadriceps|gluteo|wd|carga
lanzamiento_balon|Lanzamiento de balón a pared|otro|cuerpo|cuadriceps,hombro|wr|cardio
flex_cuello|Flexión de cuello|disco|cuello||wr|cuello
ext_cuello|Extensión de cuello|disco|cuello||wr|cuello
correr|Correr|otro|cardio||dt|cardio
cinta|Cinta de correr|maquina|cardio||dt|cardio
caminar|Caminar|otro|cardio||dt|cardio
bici|Ciclismo|otro|cardio||dt|cardio
bici_estatica|Bicicleta estática|maquina|cardio||dt|cardio
eliptica|Elíptica|maquina|cardio||dt|cardio
remo_ergo|Remoergómetro|maquina|cardio|espalda|dt|cardio
ski_ergo|Esquí ergómetro|maquina|cardio|dorsal|dt|cardio
escaladora|Escaladora|maquina|cardio|gluteo|t|cardio
comba|Saltar a la comba|otro|cardio|gemelo|t|cardio
natacion|Natación|otro|cardio||dt|cardio
hiit|Circuito por intervalos|otro|cardio||t|cardio
estiramientos|Estiramientos|otro|cuerpo||t|isometrico
yoga|Yoga|otro|cuerpo||t|isometrico`;

  const TIPS = {
    empujeH: ['Junta las escápulas y mantén los pies firmes en el suelo.', 'Baja controlado con los codos a unos 45–70° del torso.', 'Empuja sin perder el apoyo de los hombros en el banco.'],
    apertura: ['Mantén una ligera flexión de codo, siempre la misma.', 'Abre hasta notar el estiramiento sin dolor en el hombro.', 'Cierra pensando en acercar los brazos, no las manos.'],
    pullover: ['Codos casi fijos durante todo el recorrido.', 'Lleva el peso hacia arriba o atrás sin arquear la zona lumbar.', 'Tira con los dorsales hasta la altura de la cadera o el pecho.'],
    fondo: ['Hombros lejos de las orejas antes de empezar.', 'Baja hasta que el brazo quede paralelo al suelo, o antes si molesta.', 'Inclínate para dar más trabajo al pecho; erguido, al tríceps.'],
    empujeV: ['Aprieta glúteos y abdomen para no arquearte.', 'Sube el peso pegado a la cara y termina sobre la cabeza.', 'Baja al menos hasta la altura de la barbilla.'],
    lateral: ['Usa un peso que puedas subir sin balancearte.', 'Levanta hasta la altura del hombro guiando con el codo.', 'Tarda unos 2–3 segundos en bajar.'],
    posterior: ['Pecho fijo y cuello relajado.', 'Abre los brazos llevando los codos hacia fuera.', 'Pausa un instante atrás sin encoger los hombros.'],
    encogimiento: ['Brazos largos: solo se mueve el hombro.', 'Sube recto, sin girar los hombros.', 'Pausa arriba y baja despacio.'],
    traccionV: ['Empieza bajando los hombros, luego dobla los codos.', 'Lleva los codos hacia las costillas y el pecho hacia la barra.', 'Vuelve hasta estirar los brazos sin soltar la tensión.'],
    traccionH: ['Espalda neutra y abdomen firme.', 'Tira con el codo hacia la cadera y junta las escápulas.', 'Deja que el hombro avance un poco al volver.'],
    curl: ['Codos quietos junto al cuerpo o en su apoyo.', 'Sube sin ayudarte con la espalda.', 'Baja hasta casi estirar el brazo.'],
    muneca: ['Apoya los antebrazos.', 'Mueve solo la muñeca, en todo su recorrido.', 'Mejor peso ligero y ritmo lento.'],
    extTriceps: ['Fija el codo: solo se mueve el antebrazo.', 'Estira del todo y aprieta un instante.', 'Vuelve lento hasta notar el estiramiento.'],
    sentadilla: ['Pies a la anchura de los hombros y apoyo completo.', 'Coge aire y aprieta el abdomen antes de bajar.', 'Rodillas en la línea de los pies; baja lo que controles sin redondear la espalda.'],
    zancada: ['Paso lo bastante largo para bajar recto.', 'Reparte el peso en todo el pie delantero.', 'Sube empujando el suelo, sin impulso de la pierna de atrás.'],
    extRodilla: ['Ajusta el asiento para que la rodilla coincida con el eje.', 'Extiende del todo y aprieta un segundo.', 'Baja despacio, sin dejar caer el peso.'],
    bisagra: ['Lleva la cadera atrás con la espalda neutra.', 'Mantén el peso pegado al cuerpo.', 'Sube apretando glúteos, sin echarte hacia atrás al final.'],
    puente: ['Barbilla recogida y costillas abajo.', 'Empuja con los talones hasta alinear rodilla, cadera y hombro.', 'Pausa arriba apretando el glúteo.'],
    curlFemoral: ['Cadera pegada al banco o bien estirada.', 'Dobla la rodilla en todo el recorrido.', 'Frena la vuelta durante 2–3 segundos.'],
    cadera: ['Torso estable, sin balancearte.', 'Mueve la pierna en un rango cómodo y completo.', 'Pausa en el punto de más tensión.'],
    gemelo: ['Baja el talón hasta notar el estiramiento.', 'Sube lo más alto posible sobre el dedo gordo.', 'Pausa abajo un segundo para no rebotar.'],
    abdomen: ['Acerca las costillas a la pelvis; no tires del cuello.', 'Suelta el aire al hacer el esfuerzo.', 'Para la serie cuando la zona lumbar se despegue o moleste.'],
    isometrico: ['Busca una postura alineada antes de contar.', 'Respira de forma continua.', 'Termina cuando pierdas la postura, no más tarde.'],
    olimpico: ['Aprende la técnica con poco peso.', 'La fuerza sale de piernas y cadera, los brazos guían.', 'Descansa bien: aquí la velocidad es lo que cuenta.'],
    carga: ['Torso erguido y pasos cortos.', 'Agarra fuerte y no dejes que la carga te balancee.', 'Para antes de perder la postura.'],
    cuello: ['Usa muy poco peso.', 'Movimiento lento y sin tirones.', 'Detente ante cualquier dolor u hormigueo.'],
    cardio: ['Empieza suave los primeros 5 minutos.', 'Elige un ritmo que puedas sostener el tiempo previsto.', 'Baja la intensidad de forma progresiva al terminar.']
  };

  const EXERCISES = RAW.trim().split('\n').map(l => {
    const [id, base, eq, m, s, type, pat] = l.split('|');
    const bare = eq === 'corporal' || eq === 'otro' || eq === 'disco' || base.toLowerCase().includes(EQUIP[eq].split(' ')[0].toLowerCase());
    return { id, base, name: bare ? base : `${base} (${EQUIP[eq].toLowerCase()})`, eq, m, s: s ? s.split(',') : [], type, pat };
  });

  /* Equivalencias de nombres al importar historiales de otras apps (ya normalizados) */
  const ALIASES = {
    'bench press barbell': 'press_banca', 'press de banca barra': 'press_banca', 'bench press dumbbell': 'press_banca_manc',
    'incline bench press barbell': 'press_inclinado', 'incline bench press dumbbell': 'press_inclinado_manc',
    'press de banca inclinado maquina smith': 'press_inclinado_smith', 'incline bench press smith machine': 'press_inclinado_smith',
    'press de banca agarre cerrado barra': 'press_banca_cerrado', 'bench press close grip barbell': 'press_banca_cerrado',
    'squat barbell': 'sentadilla', 'sentadilla barra': 'sentadilla', 'deadlift barbell': 'peso_muerto', 'peso muerto barra': 'peso_muerto',
    'romanian deadlift barbell': 'rumano', 'romanian deadlift dumbbell': 'rumano_manc', 'overhead press barbell': 'press_militar',
    'shoulder press dumbbell': 'press_hombro_manc', 'press de hombros mancuerna': 'press_hombro_manc', 'press de hombros maquina': 'press_hombro_maq',
    'lateral raise dumbbell': 'lateral_manc', 'elevacion lateral mancuerna': 'lateral_manc', 'elevacion lateral cable': 'lateral_polea', 'lateral raise cable': 'lateral_polea', 'elevacion lateral maquina': 'lateral_maq',
    'pull up': 'dominada', 'chin up': 'dominada_supina', 'dominada': 'dominada', 'lat pulldown cable': 'jalon', 'jalon al pecho cable': 'jalon', 'jalon al pecho maquina': 'jalon_maq',
    'bent over row barbell': 'remo_barra', 'seated cable row v grip cable': 'remo_polea', 'remo a un brazo cable': 'remo_polea_uni', 'remo en t': 'remo_t', 't bar row': 'remo_t',
    'jalon de dorsales con brazos rectos polea': 'jalon_recto', 'straight arm lat pulldown cable': 'jalon_recto', 'dumbbell row': 'remo_manc', 'remo mancuerna': 'remo_manc',
    'rear delt reverse fly machine': 'posterior_maq', 'vuelos posteriores maquina': 'posterior_maq', 'face pull': 'face_pull',
    'butterfly pec deck': 'apertura_maq', 'aperturas maquina': 'apertura_maq', 'chest fly machine': 'apertura_maq', 'cable fly crossovers': 'cruce_polea', 'cables cruzados': 'cruce_polea',
    'bicep curl dumbbell': 'curl_manc', 'bicep curl barbell': 'curl_barra', 'hammer curl dumbbell': 'curl_martillo', 'curl martillo mancuerna': 'curl_martillo', 'curl martillo cable': 'curl_martillo_polea',
    'curl de biceps barra': 'curl_barra', 'curl de biceps mancuerna': 'curl_manc', 'curl de biceps cable': 'curl_polea', 'curl predicador maquina': 'curl_predicador_maq',
    'triceps pushdown': 'ext_triceps_barra', 'triceps rope pushdown': 'ext_triceps_cuerda', 'extension de triceps cable': 'ext_triceps_cuerda', 'skullcrusher barbell': 'press_frances',
    'leg press machine': 'prensa', 'prensa de piernas maquina': 'prensa', 'leg extension machine': 'ext_cuadriceps', 'extension de pierna maquina': 'ext_cuadriceps', 'extension de piernas maquina': 'ext_cuadriceps',
    'lying leg curl machine': 'curl_femoral_tumbado', 'seated leg curl machine': 'curl_femoral_sentado', 'hip thrust barbell': 'hip_thrust', 'bulgarian split squat': 'bulgara',
    'hack squat machine': 'hack', 'standing calf raise machine': 'gemelo_pie', 'seated calf raise': 'gemelo_sentado', 'push up': 'flexion', 'triceps dip': 'fondos', 'plank': 'plancha',
    'crunch': 'crunch', 'hanging leg raise': 'elev_piernas', 'treadmill': 'cinta', 'running': 'correr', 'walking': 'caminar', 'cycling': 'bici', 'rowing machine': 'remo_ergo',
    /* Hevy cambió sus traducciones en 2026: el nombre viejo y el nuevo van al mismo ejercicio */
    'elevacion laterales mancuerna': 'lateral_manc', 'vuelos laterales sentado mancuerna': 'lateral_sentado', 'elevacion lateral sentado mancuerna': 'lateral_sentado', 'seated lateral raise dumbbell': 'lateral_sentado',
    'elevacion lateral a un brazo cable': 'lateral_polea', 'aperturas inclinadas mancuerna': 'apertura_inc_manc', 'aperturas mancuerna': 'apertura_manc', 'press de pecho maquina': 'press_pecho_maq',
    'chest press machine': 'press_pecho_maq', 'press de banca en declive maquina': 'press_declinado_maq', 'jalon al pecho a un brazo': 'jalon_unilateral', 'jalon de remo a un brazo': 'remo_polea_uni',
    'remo sentado con cable agarre recto': 'remo_polea', 'empuje de cadera maquina': 'hip_thrust_maq', 'extension de triceps por encima de la cabeza cable': 'ext_triceps_cabeza',
    'remo en punta': 'remo_t', 'remo con mancuerna': 'remo_manc', 'remo sentado con cable': 'remo_polea', 'remo sentado con agarre en v cable': 'remo_polea',
    'remo iso lateral': 'remo_iso', 'iso lateral row machine': 'remo_iso', 'remo inclinado con apoyo de pecho mancuerna': 'remo_pecho_apoyado', 'remo inclinado mancuerna': 'remo_inclinado_manc',
    'bent over row dumbbell': 'remo_inclinado_manc', 'remo bajo suspension': 'remo_invertido', 'rack pull': 'rack_pull', 'tiron a la cara': 'face_pull',
    'vuelos posteriores cable': 'posterior_polea', 'vuelos posteriores a un brazo cable': 'posterior_polea', 'dominada asistida': 'dominada_asistida', 'pull up assisted': 'dominada_asistida',
    'fondos asistidos': 'fondos_asistidos', 'triceps dip assisted': 'fondos_asistidos', 'fondo de triceps': 'fondos', 'press de hombros sentado maquina': 'press_hombro_maq',
    'press de hombros maquina smith': 'press_hombro_smith', 'press de hombros maquina de placas': 'press_hombro_discos', 'elevacion frontal barra': 'frontal_barra', 'elevacion frontal mancuerna': 'frontal_manc',
    'elevacion frontal cable': 'frontal_polea', 'triceps con polea': 'ext_triceps_barra', 'jalon de triceps en polea': 'ext_triceps_barra', 'extension de triceps de un brazo mancuerna': 'ext_triceps_manc',
    'overhead triceps extension cable': 'ext_triceps_cabeza', 'extension de triceps a un brazo cable': 'ext_triceps_uni', 'curl con barra ez': 'curl_ez', 'curl de biceps inclinado mancuerna': 'curl_inclinado',
    'curl de martillo cruzado': 'curl_martillo_cruzado', 'preacher curl barbell': 'curl_predicador', 'preacher curl machine': 'curl_predicador_maq', 'preacher curl dumbbell': 'curl_predicador_manc',
    'curl de piernas acostado maquina': 'curl_femoral_tumbado', 'curl de pierna sentado': 'curl_femoral_sentado', 'extension de pierna': 'ext_cuadriceps', 'press de piernas': 'prensa',
    'press de piernas sentado': 'prensa_horizontal', 'press a una pierna': 'prensa_uni', 'sentadilla maquina smith': 'sentadilla_smith', 'squat smith machine': 'sentadilla_smith',
    'sentadilla hack maquina': 'hack', 'peso muerto romano mancuerna': 'rumano_manc', 'extension de espalda hiperextension': 'hiperextension', 'extension de espalda hiperextension con peso': 'hiperextension',
    'back extension hyperextension': 'hiperextension', 'back extension weighted hyperextension': 'hiperextension', 'empuje de caderas barra': 'hip_thrust', 'impulso de cadera maquina': 'hip_thrust_maq',
    'abduccion de caderas': 'abduccion_maq', 'aduccion de caderas': 'aduccion_maq', 'hip abduction machine': 'abduccion_maq', 'hip adduction machine': 'aduccion_maq',
    'elevacion de gemelos sentado': 'gemelo_sentado', 'elevacion de gemelos de pie smith': 'gemelo_smith', 'elevacion de gemelos a una pierna macuerna': 'gemelo_manc', 'elevacion de gemelos a una pierna mancuerna': 'gemelo_manc',
    'abdominal corto maquina': 'crunch_maq', 'crunch machine': 'crunch_maq', 'rodillas al pecho en barras paralelas': 'elev_rodillas', 'cable twist down to up': 'lenador',
    'salto a la cuerda': 'comba', 'jump rope': 'comba', 'cinta': 'cinta',
    'arnold press dumbbell': 'press_arnold', 'arnold press mancuerna': 'press_arnold', 'front squat barbell': 'sentadilla_frontal', 'shrug dumbbell': 'encogimiento_manc'
  };

  const api = { MUSCLES, EQUIP, TYPES, TIPS, EXERCISES, ALIASES };
  if (typeof module !== 'undefined') module.exports = api; else root.DATA = api;
})(typeof window !== 'undefined' ? window : globalThis);
