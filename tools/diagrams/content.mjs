// The words of every article drawing, in the three languages. They follow the
// article of the same number: change the article, change this too, then run
// make.mjs again. [en, es, vi] everywhere.
export const LANGS = ['en', 'es', 'vi'];

export const DIAGRAMS = [
  {
    number: 61, name: 'self-determination-budget-sum', kind: 'sum',
    title: ['How the yearly budget is worked out', 'Cómo se calcula el presupuesto anual', 'Ngân sách cả năm được tính như thế nào'],
    rows: [
      ['', ['Authorized in the last 12 months', 'Autorizado en los últimos 12 meses', 'Đã được chấp thuận trong 12 tháng gần nhất']],
      ['+', ['Agreed, but not yet authorized', 'Acordado, pero todavía no autorizado', 'Đã đồng ý, nhưng chưa được chấp thuận chi trả']],
      ['−', ['Paid outside the program', 'Pagado fuera del programa', 'Được trả bên ngoài chương trình']],
      ['−', ['One-time costs', 'Gastos de una sola vez', 'Chi phí một lần']],
    ],
    result: ['Yearly budget', 'Presupuesto anual', 'Ngân sách cả năm'],
    alt: [
      'The sum: services authorized in the last 12 months, plus services agreed but not yet authorized, minus services paid outside the program, minus one-time costs, equals the yearly budget.',
      'La cuenta: servicios autorizados en los últimos 12 meses, más los servicios acordados pero todavía no autorizados, menos lo pagado fuera del programa, menos los gastos de una sola vez, es igual al presupuesto anual.',
      'Bài tính: dịch vụ đã được chấp thuận trong 12 tháng gần nhất, cộng dịch vụ đã đồng ý nhưng chưa được chấp thuận chi trả, trừ những khoản được trả bên ngoài chương trình, trừ chi phí một lần, bằng ngân sách cả năm.',
    ],
    caption: ['For someone who already has at least 12 months of services.', 'Para alguien que ya tiene por lo menos 12 meses de servicios.', 'Dành cho người đã có dịch vụ ít nhất 12 tháng.'],
  },
  {
    number: 62, name: 'self-determination-enrollment-timeline', kind: 'steps',
    title: ['Counting back from the start date', 'Contando hacia atrás desde la fecha de inicio', 'Đếm ngược từ ngày bắt đầu'],
    rows: [
      [['Any time before', 'En cualquier momento antes', 'Bất cứ lúc nào trước đó'], ['Orientation, Parts A and B', 'Orientación, Partes A y B', 'Buổi định hướng, Phần A và Phần B']],
      [['12 weeks, plus up to 30 days', '12 semanas, más hasta 30 días', '12 tuần, cộng thêm tối đa 30 ngày'], ['Ask in writing for the IPP meeting', 'Pedir por escrito la reunión del IPP', 'Yêu cầu bằng văn bản một cuộc họp IPP']],
      [['12 weeks', '12 semanas', '12 tuần'], ['IPP and budget meeting', 'Reunión del IPP y del presupuesto', 'Họp về IPP và ngân sách']],
      [['8 weeks', '8 semanas', '8 tuần'], ['Budget drafted', 'Borrador del presupuesto', 'Ngân sách được soạn nháp']],
      [['6 weeks', '6 semanas', '6 tuần'], ['Spending plan finished, payment company (FMS) chosen', 'Plan de gastos terminado y empresa de pagos (FMS) elegida', 'Kế hoạch chi tiêu đã soạn xong, đã chọn công ty lo việc chi trả (FMS)']],
      [['4 weeks or more', '4 semanas o más', '4 tuần trở lên'], ['Sign up with the payment company', 'Inscribirse con la empresa de pagos', 'Đăng ký với công ty lo việc chi trả']],
      [['2 weeks', '2 semanas', '2 tuần'], ['Payment authorizations approved', 'Autorizaciones de pago aprobadas', 'Các văn bản chấp thuận chi trả đã được duyệt']],
      [['Start', 'Inicio', 'Bắt đầu'], ['Spending plan begins', 'Empieza el plan de gastos', 'Kế hoạch chi tiêu bắt đầu']],
    ],
    lastStrong: true,
    alt: [
      'Timeline counted back from the start date. Any time before: orientation, Parts A and B. 12 weeks, plus up to 30 days: ask in writing for the IPP meeting. 12 weeks: IPP and budget meeting. 8 weeks: budget drafted. 6 weeks: spending plan finished and payment company chosen. 4 weeks or more: sign up with the payment company. 2 weeks: payment authorizations approved. Start: spending plan begins.',
      'Línea de tiempo contada hacia atrás desde la fecha de inicio. En cualquier momento antes: orientación, Partes A y B. 12 semanas, más hasta 30 días: pedir por escrito la reunión del IPP. 12 semanas: reunión del IPP y del presupuesto. 8 semanas: borrador del presupuesto. 6 semanas: plan de gastos terminado y empresa de pagos elegida. 4 semanas o más: inscribirse con la empresa de pagos. 2 semanas: autorizaciones de pago aprobadas. Inicio: empieza el plan de gastos.',
      'Các mốc thời gian đếm ngược từ ngày bắt đầu. Bất cứ lúc nào trước đó: buổi định hướng, Phần A và Phần B. 12 tuần, cộng thêm tối đa 30 ngày: yêu cầu bằng văn bản một cuộc họp IPP. 12 tuần: họp về IPP và ngân sách. 8 tuần: ngân sách được soạn nháp. 6 tuần: kế hoạch chi tiêu đã soạn xong và đã chọn công ty lo việc chi trả. 4 tuần trở lên: đăng ký với công ty lo việc chi trả. 2 tuần: các văn bản chấp thuận chi trả đã được duyệt. Bắt đầu: kế hoạch chi tiêu bắt đầu.',
    ],
    caption: [
      "North Los Angeles County Regional Center's timeline, read in December 2026. The 30 days is state law. Other centers may differ.",
      'Plazos de North Los Angeles County Regional Center, leídos en diciembre de 2026. Los 30 días son de la ley del estado. Otros centros pueden tener plazos distintos.',
      'Lịch trình của Trung tâm Khu vực North Los Angeles County, chúng tôi đọc vào tháng 12 năm 2026. 30 ngày là theo luật tiểu bang. Các trung tâm khác có thể khác.',
    ],
  },
  {
    number: 65, name: 'set-aside-apartment-two-tracks', kind: 'lanes',
    title: ['Two requests, side by side', 'Dos solicitudes, al mismo tiempo', 'Hai yêu cầu, làm song song'],
    lanes: [
      { head: ['The apartment', 'El apartamento', 'Căn hộ'], steps: [
        ['Ask the service coordinator', 'Pregunte al coordinador de servicios', 'Hỏi điều phối viên dịch vụ'],
        ['The Regional Center refers the person', 'El Centro Regional refiere a la persona', 'Trung tâm khu vực giới thiệu người đó'],
        ['The building checks income and background', 'El edificio revisa los ingresos y los antecedentes', 'Tòa nhà kiểm tra thu nhập và lý lịch'],
        ['The person signs the lease', 'La persona firma el contrato de alquiler', 'Người đó ký hợp đồng thuê nhà'],
      ] },
      { head: ['The support', 'El apoyo', 'Sự hỗ trợ'], steps: [
        ['Ask the service coordinator', 'Pregunte al coordinador de servicios', 'Hỏi điều phối viên dịch vụ'],
        ['The person’s needs are assessed', 'Se evalúan las necesidades de la persona', 'Nhu cầu của người đó được đánh giá'],
        ['The Regional Center decides on the hours', 'El Centro Regional decide las horas', 'Trung tâm khu vực quyết định số giờ'],
        ['Support starts', 'Empieza el apoyo', 'Sự hỗ trợ bắt đầu'],
      ] },
    ],
    result: ['A home, with help in it', 'Un hogar con ayuda', 'Có nhà ở, và có người giúp'],
    alt: [
      'Two separate paths. The apartment: ask the service coordinator, the Regional Center refers the person, the building checks income and background, the person signs the lease. The support: ask the service coordinator, needs are assessed, the Regional Center decides on the hours, support starts. Both lead to a home with help in it.',
      'Dos caminos separados. El apartamento: preguntar al coordinador de servicios, el Centro Regional refiere a la persona, el edificio revisa los ingresos y los antecedentes, la persona firma el contrato de alquiler. El apoyo: preguntar al coordinador de servicios, se evalúan las necesidades, el Centro Regional decide las horas, empieza el apoyo. Los dos llevan a un hogar con ayuda.',
      'Hai đường riêng. Căn hộ: hỏi điều phối viên dịch vụ, Trung tâm khu vực giới thiệu người đó, tòa nhà kiểm tra thu nhập và lý lịch, người đó ký hợp đồng thuê nhà. Sự hỗ trợ: hỏi điều phối viên dịch vụ, nhu cầu được đánh giá, Trung tâm khu vực quyết định số giờ, sự hỗ trợ bắt đầu. Cả hai dẫn đến một ngôi nhà có người giúp.',
    ],
  },
  {
    number: 67, name: 'independent-living-checklist-next-step', kind: 'pairs',
    title: ['What the marks point to', 'Qué sugieren sus marcas', 'Các dấu gợi ý điều gì'],
    rows: [
      [['Does it alone', 'La hace por su cuenta', 'Tự làm được'], ['Keep the skill going', 'Conservar la habilidad', 'Giữ kỹ năng đó'], 'a'],
      [['Needs teaching', 'Necesita que le enseñen', 'Cần được dạy'], ['Skills training (ILS)', 'Capacitación en habilidades (ILS)', 'Huấn luyện kỹ năng (ILS)'], 'b'],
      [['Needs someone there, lives with family', 'Necesita a alguien presente, vive con su familia', 'Cần có người ở bên, sống với gia đình'], ['County IHSS first, then personal assistance', 'Primero IHSS del condado; después, asistencia personal', 'IHSS của quận trước, sau đó là hỗ trợ cá nhân'], 'c'],
      [['Needs someone there, in a home of their own', 'Necesita a alguien presente, en su propio hogar', 'Cần có người ở bên, trong nhà riêng'], ['Supported living (SLS)', 'Vida con apoyo (SLS)', 'Sống có hỗ trợ (SLS)'], 'c'],
    ],
    alt: [
      'Does it alone: keep the skill going. Needs teaching: skills training (ILS). Needs someone there and lives with family: county IHSS first, then personal assistance. Needs someone there in a home of their own: supported living (SLS).',
      'La hace por su cuenta: conservar la habilidad. Necesita que le enseñen: capacitación en habilidades (ILS). Necesita a alguien presente y vive con su familia: primero IHSS del condado, después asistencia personal. Necesita a alguien presente en su propio hogar: vida con apoyo (SLS).',
      'Tự làm được: giữ kỹ năng đó. Cần được dạy: huấn luyện kỹ năng (ILS). Cần có người ở bên và sống với gia đình: IHSS của quận trước, sau đó là hỗ trợ cá nhân. Cần có người ở bên trong nhà riêng: sống có hỗ trợ (SLS).',
    ],
  },
  {
    number: 69, name: 'regional-center-application-deadlines', kind: 'steps',
    title: ['The deadlines after you ask', 'Los plazos después de su solicitud', 'Các thời hạn sau khi quý vị yêu cầu'],
    rows: [
      [['Day one', 'Primer día', 'Ngày đầu'], ['You ask for intake', 'Usted pide la admisión (intake)', 'Quý vị xin làm thủ tục tiếp nhận (intake)']],
      [['Within 15 working days', 'Dentro de 15 días hábiles', 'Trong 15 ngày làm việc'], ['The center does the intake', 'El Centro Regional hace la admisión', 'Trung tâm làm thủ tục tiếp nhận']],
      [['Within 120 days after intake', 'Dentro de 120 días después de la admisión', 'Trong 120 ngày sau khi tiếp nhận'], ['Any assessment is done. In urgent cases, 60 days', 'Se termina la evaluación, si hace falta una. En casos urgentes, 60 días', 'Việc đánh giá, nếu có, phải hoàn tất. Nếu khẩn cấp, 60 ngày']],
      [['Within 60 days after the assessment', 'Dentro de 60 días después de la evaluación', 'Trong 60 ngày sau khi đánh giá xong'], ['If eligible, the first plan is finished', 'Si la persona es elegible, se termina el primer plan', 'Nếu hội đủ điều kiện, kế hoạch đầu tiên hoàn tất']],
    ],
    alt: [
      'Day one: you ask for intake. Within 15 working days: the center does the intake. Within 120 days after intake: any assessment is done, or within 60 days in urgent cases. Within 60 days after the assessment: if the person is eligible, the first plan is finished.',
      'Primer día: usted pide la admisión. Dentro de 15 días hábiles: el Centro Regional hace la admisión. Dentro de 120 días después de la admisión: se termina la evaluación, si hace falta una, o dentro de 60 días en casos urgentes. Dentro de 60 días después de la evaluación: si la persona es elegible, se termina el primer plan.',
      'Ngày đầu: quý vị xin làm thủ tục tiếp nhận. Trong 15 ngày làm việc: trung tâm làm thủ tục tiếp nhận. Trong 120 ngày sau khi tiếp nhận: việc đánh giá, nếu có, phải hoàn tất, hoặc trong 60 ngày nếu khẩn cấp. Trong 60 ngày sau khi đánh giá xong: nếu người đó hội đủ điều kiện, kế hoạch đầu tiên hoàn tất.',
    ],
  },
  {
    number: 71, name: 'coordinated-family-support-steps', kind: 'steps', numbered: true,
    title: ['How to get Coordinated Family Support', 'Cómo obtener el Apoyo Familiar Coordinado', 'Cách xin Hỗ Trợ Gia Đình Phối Hợp'],
    rows: [
      [null, ['Tell the service coordinator', 'Dígale al coordinador de servicios', 'Cho điều phối viên dịch vụ biết']],
      [null, ['Go through the state form with the planning team', 'Revise el formulario del estado con el equipo de planificación', 'Cùng nhóm lập kế hoạch xem qua mẫu đơn của tiểu bang']],
      [null, ['Meet the agency, which proposes a plan', 'Reúnase con la agencia, que propone un plan', 'Gặp cơ quan CFS để cơ quan đề nghị một kế hoạch']],
      [null, ['The Regional Center decides', 'El Centro Regional decide', 'Trung tâm khu vực quyết định']],
      [null, ['If approved, regular support starts', 'Si lo aprueba, empieza el apoyo regular', 'Nếu được chấp thuận, sự hỗ trợ thường xuyên bắt đầu']],
    ],
    lastStrong: true,
    alt: [
      'Five steps: tell the service coordinator, go through the state form with the planning team, meet the agency, which proposes a plan, the Regional Center decides, and if approved, regular support starts.',
      'Cinco pasos: decirle al coordinador de servicios, revisar el formulario del estado con el equipo de planificación, reunirse con la agencia, que propone un plan, el Centro Regional decide y, si lo aprueba, empieza el apoyo regular.',
      'Năm bước: cho điều phối viên dịch vụ biết, cùng nhóm lập kế hoạch xem qua mẫu đơn của tiểu bang, gặp cơ quan CFS để cơ quan đề nghị một kế hoạch, Trung tâm khu vực quyết định, và nếu được chấp thuận, sự hỗ trợ thường xuyên bắt đầu.',
    ],
  },
  {
    number: 72, name: 'own-worker-or-agency-hourly-cost', kind: 'cost',
    title: ['The cost of one hour', 'Lo que cuesta una hora', 'Chi phí cho một giờ'],
    note: ['Made-up example', 'Ejemplo inventado', 'Ví dụ tự đặt ra'],
    bars: [
      { head: ['Your own worker', 'Su propio trabajador', 'Nhân viên tự thuê'], total: '$28.80', parts: [[24, ['Wage $24', 'Salario $24', 'Lương $24'], 'a'], [4.8, null, 'b']],
        extra: ['+ $4.80 employer costs', '+ $4.80 de costos de empleador', '+ $4.80 chi phí của chủ thuê'],
        who: ['You handle hiring, training, schedules and sick days', 'Usted se encarga de contratar, capacitar, fijar los horarios y cubrir los días en que el trabajador está enfermo', 'Quý vị lo việc tuyển, huấn luyện, xếp lịch và tìm người thay khi nhân viên bị bệnh'] },
      { head: ['An agency', 'Una agencia', 'Một cơ quan'], total: '$40.00', parts: [[40, ['Hourly rate $40', 'Tarifa por hora $40', 'Mức giá mỗi giờ $40'], 'c']],
        who: ['The agency handles hiring, training and schedules', 'La agencia se encarga de contratar, capacitar y fijar los horarios', 'Cơ quan lo việc tuyển, huấn luyện và xếp lịch'] },
    ],
    max: 40,
    alt: [
      'Made-up example of one hour. Your own worker: $24 wage plus $4.80 employer costs, $28.80 in all, and you handle hiring, training, schedules and sick days. An agency: an hourly rate of $40, and the agency handles hiring, training and schedules.',
      'Ejemplo inventado de una hora. Su propio trabajador: salario de $24 más $4.80 de costos de empleador, $28.80 en total, y usted se encarga de contratar, capacitar, fijar los horarios y cubrir los días en que el trabajador está enfermo. Una agencia: tarifa de $40 por hora, y la agencia se encarga de contratar, capacitar y fijar los horarios.',
      'Ví dụ tự đặt ra cho một giờ. Nhân viên tự thuê: lương $24 cộng $4.80 chi phí của chủ thuê, tổng cộng $28.80, và quý vị lo việc tuyển, huấn luyện, xếp lịch và tìm người thay khi nhân viên bị bệnh. Một cơ quan: mức giá $40 mỗi giờ, và cơ quan lo việc tuyển, huấn luyện và xếp lịch.',
    ],
    caption: ["Invented numbers. $40 is not Bism's rate.", 'Números inventados. $40 no es la tarifa de Bism.', 'Các con số là tự đặt ra. $40 không phải là mức giá của Bism.'],
  },
  {
    number: 73, name: 'supported-living-supportive-housing-assisted-living', kind: 'scenes',
    title: ['Three names, three different things', 'Tres nombres, tres cosas distintas', 'Ba tên gọi, ba điều khác nhau'],
    rows: [
      ['living', ['Supported living', 'Vida con apoyo', 'Sống có hỗ trợ'], ['Help comes to the person’s own home', 'La ayuda llega al propio hogar de la persona', 'Sự giúp đỡ đến nhà riêng của người đó']],
      ['housing', ['Supportive housing', 'Vivienda de apoyo', 'Nhà ở có dịch vụ kèm theo'], ['A rented apartment, linked to services', 'Un apartamento alquilado, vinculado a servicios', 'Căn hộ do người đó tự thuê, có liên kết với các dịch vụ']],
      ['assisted', ['Assisted living', 'Vida asistida', 'Nhà chăm sóc người cao niên'], ['The person moves into a licensed home that gives care', 'La persona se muda a un hogar con licencia que da el cuidado', 'Người đó dọn vào một nơi có giấy phép chăm sóc']],
    ],
    alt: [
      'Supported living: help comes to the person’s own home. Supportive housing: a rented apartment, linked to services. Assisted living: the person moves into a licensed home that gives care.',
      'Vida con apoyo: la ayuda llega al propio hogar de la persona. Vivienda de apoyo: un apartamento alquilado, vinculado a servicios. Vida asistida: la persona se muda a un hogar con licencia que da el cuidado.',
      'Sống có hỗ trợ: sự giúp đỡ đến nhà riêng của người đó. Nhà ở có dịch vụ kèm theo: căn hộ do người đó tự thuê, có liên kết với các dịch vụ. Nhà chăm sóc người cao niên: người đó dọn vào một nơi có giấy phép chăm sóc.',
    ],
  },
  {
    number: 74, name: 'ihss-and-self-determination-week', kind: 'week',
    title: ['One week with both', 'Una semana con los dos', 'Một tuần với cả hai'],
    note: ['Made-up example', 'Ejemplo inventado', 'Ví dụ tự đặt ra'],
    days: [['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']],
    hours: [[8, '8:00'], [10, '10:00'], [12, '12:00'], [14, '2:00'], [16, '4:00'], [18, '6:00'], [20, '8:00']],
    blocks: [
      ...[0, 1, 2, 3, 4, 5, 6].map((d) => [d, 7.5, 9, 'a']), [5, 9, 12, 'a'], [1, 10, 12, 'a'],
      [0, 16, 19, 'c'], [2, 16, 19, 'c'], [1, 13, 16, 'c'], [4, 13, 16, 'c'], [3, 17, 20, 'c'],
    ],
    legend: [
      ['a', ['IHSS: 15.5 hours', 'IHSS: 15.5 horas', 'IHSS: 15.5 giờ']],
      ['c', ['Program budget: 15 hours', 'Presupuesto del programa: 15 horas', 'Ngân sách chương trình: 15 giờ']],
    ],
    alt: [
      'Made-up week. IHSS, 15.5 hours: every day 7:30 to 9:00, Tuesday 10:00 to 12:00 and Saturday 9:00 to 12:00. Program budget, 15 hours: Monday and Wednesday 4:00 to 7:00, Tuesday and Friday 1:00 to 4:00, Thursday 5:00 to 8:00. No two blocks overlap.',
      'Semana inventada. IHSS, 15.5 horas: todos los días de 7:30 a 9:00, martes de 10:00 a 12:00 y sábado de 9:00 a 12:00. Presupuesto del programa, 15 horas: lunes y miércoles de 4:00 a 7:00, martes y viernes de 1:00 a 4:00, jueves de 5:00 a 8:00. Ningún bloque coincide con otro.',
      'Một tuần tự đặt ra. IHSS, 15.5 giờ: mỗi ngày từ 7:30 đến 9:00 sáng, Thứ Ba từ 10:00 sáng đến 12:00 trưa và Thứ Bảy từ 9:00 sáng đến 12:00 trưa. Ngân sách chương trình, 15 giờ: Thứ Hai và Thứ Tư từ 4:00 chiều đến 7:00 tối, Thứ Ba và Thứ Sáu từ 1:00 đến 4:00 chiều, Thứ Năm từ 5:00 chiều đến 8:00 tối. Không có hai khung giờ nào trùng nhau.',
    ],
  },
  {
    number: 80, name: 'group-home-level-staff-hours', kind: 'bars',
    title: ['Staff hours a week, by level', 'Horas de personal por semana, según el nivel', 'Số giờ nhân viên mỗi tuần, theo cấp độ'],
    note: ['Four residents, home all day, every day', 'Cuatro residentes, en casa todo el día, todos los días', 'Bốn người ở, có mặt ở nhà cả ngày, mỗi ngày'],
    level: ['Level', 'Nivel', 'Cấp độ'],
    rows: [[2, 168], [3, 180], [4, 220], [5, 260], [6, 312], [7, null]],
    empty: ['Set for each home', 'Se fijan para cada hogar', 'Định riêng cho từng nhà'],
    max: 312,
    alt: [
      'Weekly staff hours for four residents who are home all day, every day. Level 2: 168. Level 3: 180. Level 4: 220. Level 5: 260. Level 6: 312. Level 7: set for each home.',
      'Horas de personal por semana para cuatro residentes que están en casa todo el día, todos los días. Nivel 2: 168. Nivel 3: 180. Nivel 4: 220. Nivel 5: 260. Nivel 6: 312. Nivel 7: se fijan para cada hogar.',
      'Số giờ làm việc của nhân viên mỗi tuần cho bốn người ở nhà cả ngày, mỗi ngày. Cấp độ 2: 168. Cấp độ 3: 180. Cấp độ 4: 220. Cấp độ 5: 260. Cấp độ 6: 312. Cấp độ 7: được định riêng cho từng nhà.',
    ],
    caption: ["The state's figures, checked in December 2026. The number can be lower when residents are out.", 'Cifras del estado, revisadas en diciembre de 2026. El número puede ser menor cuando los residentes salen.', 'Số liệu của tiểu bang, kiểm tra vào tháng 12 năm 2026. Con số có thể thấp hơn khi những người ở đó ra ngoài.'],
  },
  {
    number: 87, name: 'living-costs-and-support-paid-separately', kind: 'pots',
    title: ['Two pots of money', 'Dos fuentes de dinero', 'Hai nguồn tiền riêng'],
    pots: [
      { tone: 'c', from: ['SSI, wages, CalFresh (food only)', 'SSI, sueldo, CalFresh (solo comida)', 'SSI, tiền lương, CalFresh (chỉ mua thực phẩm)'], head: ['Living costs', 'Gastos de vida', 'Chi phí sinh hoạt'], to: [['Rent', 'Renta', 'Tiền thuê nhà'], ['Food', 'Comida', 'Thực phẩm'], ['Utilities', 'Luz, gas y agua', 'Điện, ga, nước'], ['Phone', 'Teléfono', 'Điện thoại']] },
      { tone: 'a', from: ['Regional Center, IHSS', 'Centro Regional, IHSS', 'Trung tâm khu vực, IHSS'], head: ['Support', 'Apoyo', 'Sự hỗ trợ'], to: [['Staff hours', 'Horas de personal', 'Số giờ của nhân viên']] },
    ],
    alt: [
      'Two separate pots of money. Living costs: SSI and wages pay for rent, food, utilities and phone; CalFresh pays for food only. Support: the Regional Center and IHSS pay for staff hours.',
      'Dos fuentes de dinero separadas. Gastos de vida: el SSI y el sueldo pagan la renta, la comida, la luz, el gas, el agua y el teléfono; CalFresh paga solo la comida. Apoyo: el Centro Regional e IHSS pagan las horas de personal.',
      'Hai nguồn tiền riêng. Chi phí sinh hoạt: SSI và tiền lương trả tiền thuê nhà, thực phẩm, điện, ga, nước và điện thoại; CalFresh chỉ để mua thực phẩm. Sự hỗ trợ: Trung tâm khu vực và IHSS trả cho số giờ của nhân viên.',
    ],
    caption: ['CalFresh pays for food only.', 'CalFresh paga solo la comida.', 'CalFresh chỉ để mua thực phẩm.'],
  },
];
