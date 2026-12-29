// Form-cue guides for exercises (v2.11.0) — short "how to do it" steps shown
// from an info button on the QuickAdd exercise picker card. Kept deliberately
// short (2-4 steps) and text-only (no images/video — GitHub Pages hosting,
// keep the bundle light). Covers all SYSTEM_PRESETS ids.

export interface ExerciseGuide {
  steps: string[];
  tips?: string[];
}

export const EXERCISE_GUIDES: Record<string, ExerciseGuide> = {
  // Strength (bodyweight)
  pushup: {
    steps: [
      'Hai tay rộng hơn vai, thân người thẳng từ đầu đến gót chân',
      'Khuỷu tay gập chếch ~45° so với thân, không xoè ngang',
      'Hạ ngực gần chạm sàn rồi đẩy thẳng tay lên',
    ],
    tips: ['Không võng lưng hoặc chổng mông', 'Siết bụng suốt động tác để giữ thân thẳng'],
  },
  pullup: {
    steps: [
      'Bám xà rộng hơn vai, treo người thẳng tay',
      'Kéo người lên đến khi cằm qua xà, siết vai xuống-ra sau',
      'Hạ người từ từ về vị trí ban đầu, tay duỗi hết cỡ',
    ],
    tips: ['Tránh đu người/lấy đà bằng chân', 'Không thả rơi đột ngột ở pha hạ xuống'],
  },
  squat: {
    steps: [
      'Chân rộng bằng vai, mũi chân hơi mở ra ngoài',
      'Đẩy hông ra sau và hạ xuống như ngồi ghế, lưng thẳng',
      'Đầu gối hướng theo mũi chân, xuống đến khi đùi song song sàn rồi đứng lên',
    ],
    tips: ['Không để đầu gối đổ vào trong', 'Giữ gót chân chạm sàn suốt động tác'],
  },
  lunge: {
    steps: [
      'Bước một chân dài về phía trước, thân người thẳng',
      'Hạ người xuống đến khi cả hai gối gập ~90°',
      'Đẩy gót chân trước để đứng lên, đổi chân',
    ],
    tips: ['Đầu gối trước không vượt quá mũi chân', 'Giữ thân trên thẳng, không đổ người tới trước'],
  },
  burpee: {
    steps: [
      'Squat xuống, chống tay ra sàn rồi bật chân về sau thành plank',
      'Chống đẩy (tuỳ chọn), bật chân về lại tư thế squat',
      'Bật nhảy thẳng lên cao, tay đưa lên trời',
    ],
    tips: ['Giữ lưng thẳng khi bật chân ra/vào, tránh võng lưng thấp'],
  },
  dip: {
    steps: [
      'Hai tay chống lên ghế/bậc, chân duỗi thẳng phía trước',
      'Hạ người xuống bằng cách gập khuỷu tay ra sau, khuỷu ~90°',
      'Đẩy tay để nâng người lên vị trí ban đầu',
    ],
    tips: ['Không hạ quá sâu nếu vai/khuỷu chưa quen', 'Giữ vai xuống, tránh nhún vai lên tai'],
  },

  // Core / Bụng
  plank: {
    steps: [
      'Chống khuỷu tay và mũi chân, thân người tạo thành đường thẳng',
      'Siết bụng và mông, mắt nhìn xuống sàn',
      'Giữ tư thế đủ thời gian, hít thở đều',
    ],
    tips: ['Không võng lưng hoặc chổng mông cao', 'Vai đặt thẳng trên khuỷu tay'],
  },
  crunch: {
    steps: [
      'Nằm ngửa, gối gập, hai tay đặt sau đầu hoặc bắt chéo trước ngực',
      'Dùng cơ bụng cuộn vai và lưng trên rời khỏi sàn',
      'Hạ xuống từ từ, không thả lỏng đột ngột',
    ],
    tips: ['Không kéo cổ bằng tay', 'Chỉ cuộn lưng trên, không cần ngồi hẳn dậy'],
  },
  situp: {
    steps: [
      'Nằm ngửa, gối gập, bàn chân cố định trên sàn',
      'Siết bụng, ngồi dậy đến khi thân trên gần vuông góc với sàn',
      'Hạ xuống từ từ về vị trí ban đầu',
    ],
    tips: ['Không giật người bằng đà', 'Giữ cằm hơi hướng xuống để tránh mỏi cổ'],
  },
  leg_raise: {
    steps: [
      'Nằm ngửa, hai tay đặt dưới mông hoặc cạnh thân để giữ lưng',
      'Giữ chân thẳng, nâng lên vuông góc với sàn',
      'Hạ xuống từ từ, không chạm sàn hẳn giữa các lần lặp',
    ],
    tips: ['Ép lưng dưới xuống sàn để tránh võng lưng'],
  },
  bicycle_crunch: {
    steps: [
      'Nằm ngửa, tay sau đầu, gối gập 90°',
      'Xoay người đưa khuỷu tay chạm gối đối diện, chân kia duỗi thẳng',
      'Đổi bên liên tục theo nhịp đạp xe',
    ],
    tips: ['Xoay bằng cơ bụng chéo, không kéo cổ bằng tay'],
  },
  mountain_climber: {
    steps: [
      'Vào tư thế plank cao, hai tay thẳng dưới vai',
      'Kéo luân phiên từng gối về phía ngực',
      'Giữ nhịp nhanh nhưng thân người ổn định, không nhấp nhô hông',
    ],
    tips: ['Không để mông nhô cao làm mất tư thế plank'],
  },
  russian_twist: {
    steps: [
      'Ngồi, gối gập, ngả thân trên ra sau một góc, giữ lưng thẳng',
      'Hai tay chụm lại, xoay thân sang trái rồi sang phải',
      'Có thể nhấc chân khỏi sàn để tăng độ khó',
    ],
    tips: ['Xoay bằng thân trên, không chỉ vung tay'],
  },
  side_plank: {
    steps: [
      'Nằm nghiêng, chống một khuỷu tay thẳng dưới vai',
      'Nâng hông lên, thân người tạo đường thẳng từ đầu đến chân',
      'Giữ tư thế, siết cơ liên sườn, rồi đổi bên',
    ],
    tips: ['Không để hông võng xuống giữa hiệp'],
  },
  reverse_crunch: {
    steps: [
      'Nằm ngửa, gối gập, hai tay đặt dọc thân hoặc dưới mông',
      'Cuộn hông và gối về phía ngực bằng lực cơ bụng dưới',
      'Hạ chân xuống từ từ, không đá mạnh bằng đà',
    ],
    tips: ['Chuyển động chậm và kiểm soát quan trọng hơn biên độ lớn'],
  },
  v_up: {
    steps: [
      'Nằm ngửa, tay và chân duỗi thẳng',
      'Đồng thời nâng thân trên và chân lên, chạm tay vào mũi chân tạo hình chữ V',
      'Hạ xuống từ từ về tư thế ban đầu',
    ],
    tips: ['Giữ lưng dưới ép sàn nếu chưa nâng được cao, không cần chạm tay-chân ngay từ đầu'],
  },
  flutter_kick: {
    steps: [
      'Nằm ngửa, hai tay đặt dưới mông, chân nâng nhẹ khỏi sàn',
      'Đập chân lên xuống luân phiên với biên độ nhỏ',
      'Giữ lưng dưới ép sàn suốt động tác',
    ],
    tips: ['Nếu đau lưng dưới, nâng chân cao hơn để giảm tải'],
  },
  toe_touch: {
    steps: [
      'Nằm ngửa, chân duỗi thẳng lên trần nhà',
      'Cuộn thân trên lên, vươn tay chạm mũi chân',
      'Hạ xuống từ từ, không dùng đà giật người',
    ],
    tips: ['Dùng cơ bụng để cuộn người, không kéo bằng cổ'],
  },
  ab_wheel: {
    steps: [
      'Quỳ gối, hai tay cầm con lăn đặt trước gối',
      'Lăn thẳng người về phía trước đến hết mức kiểm soát được',
      'Siết bụng kéo con lăn trở lại vị trí quỳ ban đầu',
    ],
    tips: ['Không võng lưng dưới khi lăn ra xa', 'Bắt đầu với biên độ ngắn nếu mới tập'],
  },

  // Cardio
  running: {
    steps: [
      'Khởi động nhẹ vài phút trước khi vào tốc độ chính',
      'Thân người hơi ngả nhẹ về trước, tay đánh tự nhiên theo nhịp chân',
      'Bước chân tiếp đất nhẹ nhàng dưới trọng tâm cơ thể',
    ],
    tips: ['Hít thở đều, tăng tốc độ/quãng đường từ từ qua từng buổi'],
  },
  cycling: {
    steps: [
      'Điều chỉnh yên xe vừa tầm, gối hơi gập khi bàn đạp ở điểm thấp nhất',
      'Giữ lưng thẳng tự nhiên, tay thả lỏng trên ghi-đông',
      'Đạp đều nhịp, tránh gồng cứng vai',
    ],
    tips: ['Kiểm tra phanh và mũ bảo hiểm nếu đạp ngoài trời'],
  },
  jumping_jacks: {
    steps: [
      'Đứng thẳng, hai tay xuôi theo thân',
      'Bật nhảy dang chân rộng bằng vai, đồng thời đưa hai tay lên qua đầu',
      'Bật nhảy trở lại tư thế ban đầu, lặp lại theo nhịp',
    ],
    tips: ['Tiếp đất nhẹ nhàng bằng mũi chân để giảm áp lực lên khớp gối'],
  },
  jump_rope: {
    steps: [
      'Cầm dây vừa tay, khuỷu tay gần thân, chỉ xoay cổ tay',
      'Bật nhảy nhẹ bằng mũi chân, đủ cao để dây luồn qua',
      'Giữ nhịp đều, mắt nhìn thẳng phía trước',
    ],
    tips: ['Tiếp đất êm bằng mũi chân, tránh nhảy quá cao gây mỏi bắp chân'],
  },
  hiit_interval: {
    steps: [
      'Mở "⏱️ Hẹn giờ HIIT" ở trang chủ, chọn Tabata / EMOM / HIIT 40/20 hoặc tự chỉnh',
      'Trong pha TẬP: làm hết sức 1 bài (burpee, squat, hít đất, leo núi, tạ đơn...)',
      'Trong pha NGHỈ: thở sâu, chuẩn bị bài kế tiếp — EMOM thì nghỉ phần còn lại của phút',
    ],
    tips: ['Khởi động 3–5 phút trước khi bắt đầu', 'Giữ đúng kỹ thuật, giảm tốc độ nếu form bị vỡ'],
  },

  // Mobility
  yoga: {
    steps: [
      'Chọn không gian yên tĩnh, trải thảm và khởi động nhẹ khớp cổ tay/cổ chân',
      'Di chuyển giữa các tư thế chậm rãi, đồng bộ với hơi thở',
      'Giữ mỗi tư thế vài nhịp thở trước khi chuyển tiếp',
    ],
    tips: ['Không cố ép cơ thể vào tư thế gây đau nhói'],
  },
  stretching: {
    steps: [
      'Giãn cơ khi cơ thể đã ấm (sau khi tập hoặc vận động nhẹ)',
      'Giữ mỗi tư thế giãn 15-30 giây, thở đều, không nảy người',
      'Giãn đối xứng cả hai bên cơ thể',
    ],
    tips: ['Chỉ giãn đến mức căng nhẹ, không đau'],
  },

  // Recovery
  walking: {
    steps: [
      'Giữ lưng thẳng, mắt nhìn phía trước, vai thả lỏng',
      'Bước đều, tay đánh nhẹ tự nhiên theo nhịp chân',
      'Tăng dần tốc độ hoặc quãng đường qua các buổi',
    ],
    tips: ['Chọn giày phù hợp để giảm áp lực lên khớp gối/cổ chân'],
  },
  foam_rolling: {
    steps: [
      'Đặt con lăn dưới nhóm cơ cần thư giãn (đùi, lưng, bắp chân...)',
      'Lăn chậm qua lại, dừng lâu hơn ở điểm cơ căng cứng',
      'Thở đều, tránh lăn trực tiếp lên khớp xương',
    ],
    tips: ['Không lăn lên vùng đang đau/viêm cấp tính'],
  },

  // Dumbbell (home training)
  db_bicep_curl: {
    steps: [
      'Đứng thẳng, tay cầm tạ để xuôi hai bên, khuỷu tay sát thân',
      'Gập khuỷu tay cuộn tạ lên vai, chỉ xoay ở khuỷu',
      'Hạ tạ xuống từ từ về vị trí ban đầu',
    ],
    tips: ['Không đung đưa thân người để lấy đà'],
  },
  db_hammer_curl: {
    steps: [
      'Đứng thẳng, cầm tạ theo kiểu "búa" (lòng bàn tay hướng vào thân)',
      'Gập khuỷu tay cuộn tạ lên, khuỷu giữ cố định sát thân',
      'Hạ tạ xuống từ từ, kiểm soát tốc độ',
    ],
    tips: ['Giữ cổ tay thẳng, không bẻ cong khi cuộn tạ'],
  },
  db_tricep_ext: {
    steps: [
      'Đứng hoặc ngồi, hai tay nâng tạ thẳng qua đầu',
      'Gập khuỷu tay hạ tạ ra sau đầu, khuỷu hướng lên trần',
      'Duỗi thẳng tay đưa tạ trở lại vị trí trên đầu',
    ],
    tips: ['Giữ khuỷu tay cố định, không xoè ra hai bên'],
  },
  db_tricep_kick: {
    steps: [
      'Cúi người ra trước, lưng thẳng, cánh tay trên song song sàn',
      'Duỗi thẳng cẳng tay ra sau bằng lực cơ tay sau',
      'Gập khuỷu tay trở lại vị trí ban đầu, kiểm soát chậm',
    ],
    tips: ['Chỉ di chuyển cẳng tay, giữ cánh tay trên bất động'],
  },
  db_shoulder_press: {
    steps: [
      'Đứng hoặc ngồi, tạ nâng ngang vai, lòng bàn tay hướng ra trước',
      'Đẩy thẳng tạ lên trên đầu, không khoá cứng khuỷu tay',
      'Hạ tạ xuống từ từ về vị trí ngang vai',
    ],
    tips: ['Siết bụng để tránh võng lưng khi đẩy tạ lên'],
  },
  db_lateral_raise: {
    steps: [
      'Đứng thẳng, tạ cầm hai bên thân, khuỷu tay hơi gập nhẹ',
      'Nâng tạ sang ngang đến khi cánh tay song song sàn',
      'Hạ tạ xuống từ từ, kiểm soát tốc độ',
    ],
    tips: ['Không dùng đà hất tạ lên, ưu tiên tạ nhẹ đúng kỹ thuật'],
  },
  db_front_raise: {
    steps: [
      'Đứng thẳng, tạ cầm phía trước đùi',
      'Nâng thẳng tay tạ ra trước đến ngang vai',
      'Hạ tạ xuống từ từ về vị trí ban đầu',
    ],
    tips: ['Tránh đung đưa thân người để lấy đà nâng tạ'],
  },
  db_chest_press: {
    steps: [
      'Nằm ngửa trên sàn/ghế, gối gập, mỗi tay cầm một tạ ngang ngực',
      'Đẩy tạ thẳng lên trên, gần khoá khuỷu tay',
      'Hạ tạ xuống từ từ về ngang ngực',
    ],
    tips: ['Giữ lưng dưới áp sát mặt sàn/ghế, không ưỡn quá mức'],
  },
  db_chest_fly: {
    steps: [
      'Nằm ngửa, hai tay cầm tạ duỗi thẳng trên ngực, khuỷu hơi gập',
      'Mở rộng hai tay sang hai bên như ôm vòng cung',
      'Khép tay lại về vị trí trên ngực, siết cơ ngực',
    ],
    tips: ['Giữ khuỷu tay hơi gập cố định suốt động tác để bảo vệ khớp vai'],
  },
  db_bent_row: {
    steps: [
      'Cúi người ra trước, lưng thẳng, gối hơi gập, tạ cầm hai tay buông thẳng',
      'Kéo tạ lên sát hông, khuỷu tay ép sát thân',
      'Hạ tạ xuống từ từ, kiểm soát chuyển động',
    ],
    tips: ['Không cong lưng khi cúi người, giữ cột sống trung tính'],
  },
  db_single_arm_row: {
    steps: [
      'Chống một tay và một gối lên ghế, lưng thẳng song song sàn',
      'Tay còn lại kéo tạ lên sát hông, khuỷu ép sát thân',
      'Hạ tạ xuống từ từ, đổi bên sau khi hết hiệp',
    ],
    tips: ['Không xoay thân để lấy đà kéo tạ'],
  },
  db_goblet_squat: {
    steps: [
      'Ôm tạ trước ngực bằng hai tay, chân rộng hơn vai',
      'Hạ người xuống như squat thường, giữ tạ sát ngực',
      'Đẩy gót chân xuống sàn để đứng lên',
    ],
    tips: ['Giữ lưng thẳng, không để tạ kéo người chúi về trước'],
  },
  db_lunge: {
    steps: [
      'Cầm tạ hai tay xuôi theo thân, bước dài một chân về trước',
      'Hạ người xuống đến khi cả hai gối gập ~90°',
      'Đẩy gót chân trước để đứng lên, đổi chân',
    ],
    tips: ['Đầu gối trước không vượt quá mũi chân'],
  },
  db_sumo_squat: {
    steps: [
      'Đứng chân rộng, mũi chân mở ra ngoài, tạ cầm hai tay trước thân',
      'Hạ người thẳng xuống, đầu gối hướng theo mũi chân',
      'Đẩy gót chân xuống sàn để đứng lên',
    ],
    tips: ['Giữ lưng thẳng, siết mông ở đỉnh động tác'],
  },
  db_rdl: {
    steps: [
      'Đứng thẳng, tạ cầm hai tay trước đùi, gối hơi gập',
      'Đẩy hông ra sau, hạ tạ dọc theo chân, lưng giữ thẳng',
      'Siết mông kéo thân người thẳng dậy trở lại',
    ],
    tips: ['Không cong lưng dưới, tạ luôn sát chân khi hạ xuống'],
  },
  db_deadlift: {
    steps: [
      'Đứng chân rộng bằng hông, tạ đặt sát trước ống chân',
      'Gập hông và gối, lưng thẳng, nắm tạ và đứng thẳng dậy',
      'Hạ tạ xuống theo đúng đường đi đã nâng lên',
    ],
    tips: ['Giữ cột sống trung tính suốt động tác, không tròn lưng'],
  },
  db_hip_thrust: {
    steps: [
      'Lưng trên tựa vào ghế, tạ đặt trên hông, chân co gối vuông góc',
      'Đẩy hông lên cao, siết chặt cơ mông ở đỉnh',
      'Hạ hông xuống từ từ, không chạm sàn hẳn',
    ],
    tips: ['Cằm hơi hướng xuống, tránh ưỡn cổ khi đẩy hông lên'],
  },
  db_arnold_press: {
    steps: [
      'Ngồi hoặc đứng, tạ cầm ngang vai, lòng bàn tay hướng vào thân',
      'Vừa đẩy tạ lên vừa xoay cổ tay ra ngoài đến khi tay duỗi thẳng',
      'Hạ tạ xuống từ từ, xoay ngược lại về vị trí ban đầu',
    ],
    tips: ['Chuyển động xoay cần chậm và kiểm soát, tránh giật khớp vai'],
  },
  db_upright_row: {
    steps: [
      'Đứng thẳng, tạ cầm trước đùi, hai tay gần nhau',
      'Kéo tạ lên dọc theo thân đến ngang ngực, khuỷu tay hướng lên cao',
      'Hạ tạ xuống từ từ về vị trí ban đầu',
    ],
    tips: ['Không kéo tạ quá cao gây khó chịu ở vai'],
  },
  db_reverse_fly: {
    steps: [
      'Cúi người ra trước, lưng thẳng, tạ cầm hai tay buông dưới vai',
      'Mở rộng hai tay sang ngang, siết bả vai lại gần nhau',
      'Hạ tạ xuống từ từ về vị trí ban đầu',
    ],
    tips: ['Giữ khuỷu tay hơi gập cố định, không dùng đà hất tạ'],
  },

  // Dumbbell (home training) — Phase 9
  db_farmers_carry: {
    steps: [
      'Đứng thẳng, mỗi tay cầm một tạ nặng, vai thả lỏng xuống sau',
      'Bước đi đều bước ngắn, siết bụng giữ thân người thẳng',
      'Đi hết quãng đường/thời gian rồi hạ tạ xuống có kiểm soát',
    ],
    tips: ['Không để vai so lên tai hoặc thân người nghiêng sang một bên'],
  },
  db_renegade_row: {
    steps: [
      'Vào tư thế plank cao, mỗi tay chống trên một tạ, chân mở rộng bằng vai',
      'Kéo một tạ lên sát hông, khuỷu tay ép sát thân, tay kia giữ chặt plank',
      'Hạ tạ xuống có kiểm soát, đổi bên',
    ],
    tips: ['Giữ hông ổn định, không xoay hoặc võng người khi kéo tạ'],
  },
  db_pullover: {
    steps: [
      'Nằm ngửa trên sàn/ghế, hai tay cầm chung một tạ duỗi thẳng trên ngực',
      'Hạ tạ ra sau đầu theo cung tay thẳng đến khi cảm nhận căng ở ngực/xô',
      'Kéo tạ trở lại vị trí trên ngực bằng lực cơ, không dùng đà',
    ],
    tips: ['Giữ khuỷu tay hơi gập cố định suốt động tác', 'Siết bụng để lưng dưới không bị ưỡn quá mức'],
  },
  db_concentration_curl: {
    steps: [
      'Ngồi, chống khuỷu tay lên đùi trong, tay cầm tạ buông thẳng xuống',
      'Cuộn tạ lên vai chỉ bằng chuyển động ở khuỷu tay, giữ vai bất động',
      'Hạ tạ xuống từ từ về vị trí ban đầu, đổi bên sau khi hết hiệp',
    ],
    tips: ['Không dùng vai hoặc thân người để lấy đà nâng tạ'],
  },
  db_step_up: {
    steps: [
      'Đứng trước bục/ghế chắc chắn, mỗi tay cầm một tạ xuôi theo thân',
      'Bước một chân lên bục, đẩy gót chân đó để đưa cả người lên trên',
      'Bước chân còn lại lên theo, rồi bước xuống có kiểm soát, đổi chân bắt đầu',
    ],
    tips: ['Chọn bục vừa tầm gối để tránh dồn lực xấu lên khớp gối', 'Đẩy bằng gót chân trên bục, không đà bằng chân dưới']
  },
  db_thruster: {
    steps: [
      'Đứng chân rộng bằng vai, tạ cầm ngang vai, lòng bàn tay hướng vào trong',
      'Hạ người xuống thành squat sâu, giữ lưng thẳng',
      'Đứng lên dứt khoát, mượn đà đẩy thẳng tạ lên qua đầu',
    ],
    tips: ['Bắt đầu với tạ nhẹ vì đây là động tác toàn thân cường độ cao', 'Không khoá cứng khuỷu tay/gối ở điểm cuối'],
  },

  // Dumbbell (home training) — Phase 11
  db_calf_raise: {
    steps: [
      'Đứng thẳng, mỗi tay cầm một tạ xuôi theo thân, hai chân rộng bằng hông',
      'Nhón gót lên cao hết mức, giữ 1 giây ở đỉnh',
      'Hạ gót xuống từ từ về vị trí ban đầu, kiểm soát tốc độ',
    ],
    tips: ['Có thể đứng trên bậc thềm để tăng biên độ', 'Giữ thân người thẳng, không đung đưa lấy đà'],
  },
  db_skull_crusher: {
    steps: [
      'Nằm ngửa trên sàn/ghế, hai tay cầm tạ duỗi thẳng trên ngực',
      'Gập khuỷu tay hạ tạ về phía trán, cánh tay trên giữ cố định',
      'Duỗi thẳng tay đưa tạ trở lại vị trí ban đầu',
    ],
    tips: ['Chỉ di chuyển cẳng tay, khuỷu tay không xoè ra ngoài', 'Hạ tạ chậm và kiểm soát để tránh chạm đầu'],
  },
  db_wrist_curl: {
    steps: [
      'Ngồi, cẳng tay tựa lên đùi, lòng bàn tay hướng lên, cổ tay để tự do ngoài đầu gối',
      'Gập cổ tay cuộn tạ lên cao hết mức',
      'Hạ tạ xuống từ từ, duỗi cổ tay hết cỡ rồi lặp lại',
    ],
    tips: ['Chỉ dùng tạ nhẹ vì cổ tay là khớp nhỏ, dễ mỏi', 'Giữ cẳng tay cố định suốt động tác'],
  },
  db_side_bend: {
    steps: [
      'Đứng thẳng, một tay cầm tạ xuôi bên hông, tay còn lại chống hông hoặc sau đầu',
      'Nghiêng người sang bên cầm tạ hết mức có thể, giữ lưng thẳng',
      'Trở về tư thế đứng thẳng, đổi bên sau khi hết hiệp',
    ],
    tips: ['Không xoay hoặc ngả người ra trước/sau, chỉ nghiêng sang ngang', 'Chuyển động chậm, không dùng đà đung đưa'],
  },
  db_curtsy_lunge: {
    steps: [
      'Đứng thẳng, mỗi tay cầm một tạ xuôi theo thân',
      'Bước một chân ra sau chéo qua chân trụ như động tác cúi chào (curtsy), hạ gối gần chạm sàn',
      'Đẩy gót chân trụ để đứng thẳng dậy, đổi chân',
    ],
    tips: ['Giữ thân người thẳng, không đổ người về trước', 'Đầu gối chân trụ không đổ vào trong'],
  },
  db_single_leg_deadlift: {
    steps: [
      'Đứng trên một chân, tay cùng bên hoặc cả hai tay cầm tạ',
      'Gập hông đưa thân trên xuống song song sàn, chân sau duỗi thẳng ra sau để giữ thăng bằng',
      'Siết mông kéo thân người thẳng dậy trở lại, đổi chân sau khi hết hiệp',
    ],
    tips: ['Giữ lưng thẳng suốt động tác, mắt nhìn xuống điểm cố định để giữ thăng bằng', 'Bắt đầu với tạ nhẹ hoặc không tạ để làm quen thăng bằng'],
  },

  // Dumbbell (home training) — Phase 14
  db_shrug: {
    steps: [
      'Đứng thẳng, mỗi tay cầm một tạ xuôi theo thân, hai tay thả lỏng',
      'Nhún hai vai thẳng lên cao hết mức, giữ 1 giây ở đỉnh',
      'Hạ vai xuống từ từ về vị trí ban đầu',
    ],
    tips: ['Chỉ nhún lên-xuống theo chiều thẳng đứng, không xoay tròn vai', 'Không dùng đà hoặc gập khuỷu tay để kéo tạ lên'],
  },
  db_squat: {
    steps: [
      'Đứng thẳng, chân rộng bằng vai, mỗi tay cầm một tạ xuôi hai bên đùi',
      'Đẩy hông ra sau và hạ xuống như ngồi ghế, lưng thẳng, tạ theo sát hai bên đùi',
      'Xuống đến khi đùi song song sàn rồi đẩy gót chân để đứng thẳng dậy',
    ],
    tips: ['Dễ giữ thăng bằng hơn Goblet Squat vì tạ ở hai bên thay vì ôm trước ngực — phù hợp người mới cầm tạ lần đầu', 'Không để đầu gối đổ vào trong, gót chân chạm sàn suốt động tác'],
  },
  db_russian_twist: {
    steps: [
      'Ngồi trên sàn, gối gập, hơi ngả thân trên ra sau, hai tay cầm một tạ trước bụng',
      'Xoay thân và tạ sang một bên chạm sàn (hoặc gần chạm), giữ hông ổn định',
      'Xoay ngược lại sang bên kia, tính 1 lần khi xoay đủ hai bên',
    ],
    tips: ['Xoay bằng phần thân trên, không chỉ vung tay', 'Nâng hai chân khỏi sàn để tăng độ khó khi đã quen'],
  },
  db_suitcase_carry: {
    steps: [
      'Đứng thẳng, một tay xách tạ sát thân như xách vali, tay còn lại tự nhiên',
      'Đi bộ thẳng người trong thời gian quy định, vai giữ ngang bằng (không nghiêng theo bên cầm tạ)',
      'Đổi tay sau mỗi hiệp',
    ],
    tips: ['Siết bụng bên đối diện tay cầm tạ để chống nghiêng người', 'Bước đều, không cần đi nhanh'],
  },
  db_dead_bug: {
    steps: [
      'Nằm ngửa, hai tay giơ thẳng cầm tạ trên vai, gối gập 90° trên hông',
      'Duỗi thẳng đồng thời một tay ra sau đầu và chân đối diện xuống sàn, lưng vẫn ép sát sàn',
      'Thu tay và chân về vị trí ban đầu, đổi bên',
    ],
    tips: ['Siết bụng ép cột sống sát sàn suốt động tác, không để lưng dưới ưỡn lên', 'Có thể bỏ tạ, chỉ tập tay không nếu mới bắt đầu'],
  },
  db_zottman_curl: {
    steps: [
      'Đứng thẳng, hai tay cầm tạ, lòng bàn tay hướng lên như Bicep Curl thường',
      'Cuộn tạ lên hết cỡ, sau đó xoay úp lòng bàn tay xuống ở đỉnh động tác',
      'Hạ tạ xuống chậm với lòng bàn tay vẫn úp xuống, rồi xoay ngửa lại về vị trí ban đầu',
    ],
    tips: ['Pha hạ tạ (úp tay) nên chậm để tăng hiệu quả cho cẳng tay', 'Dùng tạ nhẹ hơn Bicep Curl thường vì cẳng tay yếu hơn bắp tay'],
  },
  db_push_press: {
    steps: [
      'Đứng thẳng, tạ để ngang vai, chân rộng bằng hông',
      'Hơi chùng gối rồi bật nhẹ chân để tạo đà, đồng thời đẩy tạ thẳng lên qua đầu',
      'Duỗi thẳng tay ở trên cùng, sau đó hạ tạ có kiểm soát về lại vai',
    ],
    tips: ['Đà chân chỉ hơi chùng gối, không squat sâu', 'Không ngả người ra sau khi đẩy tạ lên'],
  },
  db_halo: {
    steps: [
      'Đứng thẳng, hai tay cầm một đầu tạ, giữ tạ ngang trước ngực',
      'Xoay tạ thành vòng tròn quanh đầu, giữ tạ gần đầu và thân người thẳng',
      'Đi hết một vòng tính 1 lần, đổi chiều xoay sau mỗi hiệp',
    ],
    tips: ['Dùng tạ nhẹ vì đây là bài khởi động/bổ trợ vai, không phải bài tạ nặng', 'Siết bụng để thân người không xoay theo tạ'],
  },
  db_waiters_carry: {
    steps: [
      "Một tay đội tạ ngang vai, lòng bàn tay ngửa lên như bưng khay (tư thế bồi bàn)",
      'Đi bộ thẳng lưng, vai không so lên tai, tay giữ tạ ổn định phía trên',
      'Đi hết thời gian/quãng đường rồi đổi tay',
    ],
    tips: ["Khác Farmer's Carry ở chỗ tạ được đội trên vai chứ không xách thấp — đòi hỏi vai ổn định hơn", 'Bắt đầu với tạ nhẹ để làm quen giữ thăng bằng trên vai'],
  },
  db_situp: {
    steps: [
      'Nằm ngửa, gối gập, bàn chân cố định trên sàn, hai tay ôm tạ trước ngực',
      'Siết bụng, ngồi dậy đến khi thân trên gần vuông góc với sàn',
      'Hạ xuống từ từ về vị trí ban đầu',
    ],
    tips: ['Giữ tạ sát ngực suốt động tác, không đưa tạ ra xa làm mất thăng bằng', 'Không giật người bằng đà'],
  },
  db_svend_press: {
    steps: [
      'Đứng thẳng, hai lòng bàn tay ép chặt hai đầu tạ (hoặc một tạ đĩa) trước ngực',
      'Duỗi thẳng tay đẩy tạ ra trước, giữ lực ép hai tay vào nhau suốt động tác',
      'Kéo tạ trở lại sát ngực, không ngừng siết ép',
    ],
    tips: ['Lực ép hai tay vào nhau quan trọng hơn trọng lượng tạ', 'Giữ vai thả lỏng xuống, không nhún vai'],
  },
  db_good_morning: {
    steps: [
      'Đứng thẳng, tạ đặt trên vai (như đòn tạ) hoặc ôm trước ngực, chân rộng bằng hông',
      'Gập hông đẩy mông ra sau, hạ thân trên xuống gần song song sàn, gối hơi chùng',
      'Siết mông và cơ sau đùi kéo thân người thẳng dậy trở lại',
    ],
    tips: ['Giữ lưng thẳng suốt động tác, không gù hoặc võng lưng', 'Bắt đầu với tạ nhẹ — đây là bài tập kỹ thuật, sai form dễ ảnh hưởng lưng dưới'],
  },
  db_woodchopper: {
    steps: [
      'Đứng chân rộng bằng vai, hai tay cầm một tạ đưa chéo xuống ngoài hông bên này',
      'Xoay thân và kéo tạ chéo lên cao qua phía đối diện, như động tác chặt củi ngược',
      'Hạ tạ về vị trí ban đầu theo đúng đường chéo, hết hiệp thì đổi bên',
    ],
    tips: ['Lực xoay đến từ hông và core, không chỉ vung tay', 'Giữ tay duỗi tương đối thẳng suốt đường di chuyển của tạ'],
  },
  db_standing_twist: {
    steps: [
      'Đứng thẳng, hai chân rộng bằng vai, hai tay cầm chung một tạ trước bụng',
      'Xoay thân trên sang một bên hết mức có thể, hông giữ cố định hướng thẳng',
      'Xoay trở lại giữa rồi sang bên còn lại — tính 1 lần khi xoay đủ 2 bên',
    ],
    tips: ['Xoay bằng phần thân trên, không xoay bằng cách vặn gối/hông', 'Dùng tạ nhẹ để tập trung vào biên độ xoay thay vì sức nặng'],
  },

  // Sport (outdoor/team sports)
  sport_football: {
    steps: [
      'Khởi động kỹ khớp cổ chân, gối, háng trước khi vào sân',
      'Chơi hết hiệp/buổi theo cường độ trận đấu hoặc giao lưu',
      'Giãn cơ nhẹ (chân, đùi sau, bắp chuối) sau khi kết thúc',
    ],
    tips: ['Uống đủ nước giữa hiệp', 'Mang giày phù hợp mặt sân (cỏ nhân tạo/sân đất) để tránh trơn trượt'],
  },
  sport_swimming: {
    steps: [
      'Khởi động vai và làm quen nước trước khi bơi tốc độ',
      'Bơi liên tục theo quãng/thời gian đã định, nghỉ ngắn giữa các set nếu cần',
      'Bơi thả lỏng vài vòng cuối để hạ nhịp tim',
    ],
    tips: ['Chú ý kỹ thuật thở đều để không bị hụt hơi giữa hồ', 'Khởi động vai kỹ tránh chấn thương vai khi bơi sải'],
  },
  db_reverse_lunge: {
    steps: [
      'Đứng thẳng, hai tay cầm tạ buông dọc người, chân rộng bằng hông',
      'Bước một chân ra sau, hạ thấp đến khi đùi trước song song sàn và gối sau gần chạm đất',
      'Đẩy gót chân trước để đứng lên, đổi chân và lặp lại',
    ],
    tips: ['Thân trên thẳng, gối trước không đổ vào trong', 'Bước lùi dễ giữ thăng bằng và nhẹ khớp gối hơn lunge bước tới'],
  },
  db_split_squat: {
    steps: [
      'Đứng quay lưng về ghế/sofa, đặt mu bàn chân sau lên mặt ghế, hai tay cầm tạ buông dọc người',
      'Bước chân trước ra xa vừa đủ, hạ người thẳng xuống đến khi đùi trước gần song song sàn',
      'Đẩy gót chân trước đứng lên; xong số rep thì đổi chân',
    ],
    tips: ['Phần lớn trọng lượng dồn lên chân trước', 'Chọn ghế vững, không trượt; nếu khó thì bỏ tạ tập tay không trước'],
  },
  db_glute_bridge: {
    steps: [
      'Nằm ngửa, gối co, bàn chân đặt sát mông, đặt 1 tạ ngang xương hông và giữ bằng hai tay',
      'Siết mông, đẩy hông lên đến khi vai-hông-gối thành một đường thẳng',
      'Giữ 1 giây trên đỉnh rồi hạ hông từ từ xuống',
    ],
    tips: ['Đẩy bằng gót chân, không ưỡn lưng quá mức', 'Không cần ghế — bài mông dễ nhất cho người mới'],
  },
  db_y_raise: {
    steps: [
      'Nằm sấp trên sàn (hoặc nằm sấp trên ghế dài), hai tay cầm tạ nhẹ duỗi về phía trước, thành hình chữ Y',
      'Nâng hai tay lên khỏi sàn bằng cách siết bả vai, ngón cái hướng lên trần',
      'Giữ 1 giây rồi hạ chậm',
    ],
    tips: ['Dùng tạ rất nhẹ (1-3kg)', 'Nhìn xuống sàn, cổ giữ trung tính; không nhún vai lên tai'],
  },
  db_plank_drag: {
    steps: [
      'Vào tư thế plank tay thẳng, chân rộng hơn vai, đặt 1 tạ ngoài tầm tay bên trái',
      'Dùng tay phải kéo tạ ngang qua người sang bên phải, hông giữ im không xoay',
      'Đổi tay, kéo tạ về lại; mỗi lần kéo là 1 rep',
    ],
    tips: ['Chân rộng hơn giúp giữ thăng bằng', 'Nếu hông lắc nhiều: hạ gối xuống sàn hoặc dùng tạ nhẹ hơn'],
  },
  db_swing: {
    steps: [
      'Đứng chân rộng hơn vai, hai tay cầm 1 đầu tạ, gập hông ra sau (như deadlift) cho tạ đưa qua giữa hai chân',
      'Bung hông mạnh về trước để tạ vung lên ngang ngực — lực đến từ hông, không phải từ tay',
      'Để tạ rơi tự nhiên, gập hông ra sau đón và lặp lại liên tục',
    ],
    tips: ['Lưng thẳng, không cong; siết mông trên đỉnh', 'Bắt đầu với tạ nhẹ để làm quen nhịp vung'],
  },
  db_lateral_lunge: {
    steps: [
      'Đứng thẳng, cầm một tạ trước ngực bằng hai tay',
      'Bước rộng sang một bên, đẩy hông ra sau và gập gối chân bước, chân còn lại thẳng',
      'Đạp chân bước để về giữa, rồi đổi bên',
    ],
    tips: ['Hai bàn chân luôn hướng thẳng về trước', 'Gót chân bước không được nhấc khỏi sàn'],
  },
  db_cross_body_curl: {
    steps: [
      'Đứng thẳng, tay cầm tạ xuôi hai bên, lòng bàn tay hướng vào đùi',
      'Cuộn tạ chéo qua ngực về phía vai đối diện, giữ cổ tay thẳng',
      'Hạ xuống từ từ và đổi tay',
    ],
    tips: ['Khuỷu tay giữ sát thân', 'Không nghiêng người để lấy đà'],
  },
  db_pushup_grip: {
    steps: [
      'Vào tư thế hít đất, hai tay nắm hai tạ đặt song song trên sàn (tạ hình lục giác/bản dẹt để không lăn)',
      'Hạ ngực xuống thấp giữa hai tạ, thân người thẳng từ đầu đến gót',
      'Đẩy tay lên về vị trí ban đầu',
    ],
    tips: ['Cổ tay giữ thẳng, không gập', 'Chỉ dùng tạ không lăn — tạ tròn dễ trượt gây ngã'],
  },
  db_bird_dog_row: {
    steps: [
      'Quỳ bốn chân, tay chống một tạ đặt trên sàn, tay kia cầm một tạ nhẹ',
      'Kéo tạ lên sát hông, đồng thời duỗi thẳng chân đối diện ra sau',
      'Hạ tạ và thu chân về, làm hết một bên rồi đổi bên',
    ],
    tips: ['Giữ lưng phẳng, hông không xoay', 'Siết bụng để giữ thăng bằng'],
  },
  db_curl_press: {
    steps: [
      'Đứng thẳng, hai tay cầm tạ xuôi hai bên',
      'Cuộn tạ lên vai như curl, rồi đẩy thẳng tạ qua đầu',
      'Hạ tạ về vai rồi xuống hông theo đường cũ',
    ],
    tips: ['Siết bụng, không ưỡn lưng khi đẩy tạ qua đầu', 'Chọn tạ nhẹ hơn khi chỉ curl'],
  },
  db_single_arm_press: {
    steps: [
      'Đứng thẳng, một tay cầm tạ ở ngang vai, tay kia thả lỏng',
      'Siết bụng, đẩy tạ thẳng lên trên đầu đến khi duỗi hết tay',
      'Hạ tạ về vai có kiểm soát — hết hiệp thì đổi tay',
    ],
    tips: ['Không nghiêng người sang bên — dùng core giữ thân thẳng', 'Siết mông để không võng lưng'],
  },
  db_reverse_curl: {
    steps: [
      'Đứng thẳng, hai tay cầm tạ úp lòng bàn tay xuống, để trước đùi',
      'Giữ khuỷu sát thân, cuộn tạ lên ngang vai',
      'Hạ tạ xuống chậm về vị trí ban đầu',
    ],
    tips: ['Dùng tạ nhẹ hơn curl thường — cẳng tay yếu hơn bắp tay', 'Giữ cổ tay thẳng, không gập'],
  },
  db_overhead_press_seated: {
    steps: [
      'Ngồi thẳng trên ghế có tựa lưng, hai tay cầm tạ ngang vai, lòng bàn tay hướng ra trước',
      'Đẩy tạ thẳng lên trên đầu cho đến khi tay gần duỗi hết',
      'Hạ tạ chậm về ngang vai',
    ],
    tips: ['Ngồi tựa lưng giúp tránh ưỡn lưng khi đẩy', 'Không khoá cứng khuỷu ở điểm cao nhất'],
  },
  sport_golf: {
    steps: [
      'Khởi động vai, lưng, hông trước khi đánh bóng',
      'Chơi hết vòng/số hố đã định, đi bộ giữa các hố (không dùng xe điện) để tăng vận động',
      'Giãn cơ lưng và vai sau khi kết thúc vòng',
    ],
    tips: ['Giữ tư thế lưng thẳng khi swing để tránh đau lưng dưới', 'Đội mũ, dùng kem chống nắng khi chơi ngoài trời lâu'],
  },
  sport_volleyball: {
    steps: [
      'Khởi động cổ tay, vai, gối trước khi vào trận',
      'Chơi hết hiệp/buổi giao lưu theo cường độ mong muốn',
      'Giãn cơ vai và bắp chân sau khi kết thúc',
    ],
    tips: ['Băng cổ tay nếu hay đập bóng mạnh để giảm chấn thương', 'Khởi động vai kỹ trước khi đập/chuyền bóng nhiều'],
  },
  sport_basketball: {
    steps: [
      'Khởi động cổ chân, gối kỹ trước khi vào sân (môn có nhiều bật nhảy/đổi hướng)',
      'Chơi hết hiệp/trận giao lưu theo cường độ mong muốn',
      'Giãn cơ đùi trước/sau và bắp chân sau khi kết thúc',
    ],
    tips: ['Mang giày bóng rổ có độ ôm cổ chân tốt để giảm nguy cơ lật cổ chân', 'Uống nước đều đặn giữa các hiệp'],
  },
};

export function getGuide(presetId: string): ExerciseGuide | undefined {
  return EXERCISE_GUIDES[presetId];
}
