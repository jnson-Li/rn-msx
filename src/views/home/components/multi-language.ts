const translations: Record<string, Record<string, string>> = {
    zh: {
        stonks_today_profit_title: '今日收益',
        stonks_beginning_asset: '期初资产',
        stonks_ending_asset: '期末资产',
        stonks_net_inflow_asset: '净流入资产',
        stonks_deposit: '充币',
        stonks_withdraw: '提币',
        stonks_other: '其他',
        stonks_today_profit_formula_1: '利润 = 期末资产 - 期初资产 - 净流入资产',
        stonks_today_profit_formula_2: '净流入资产 = 充币 + 提币 + 其他',
        stonks_today_profit_disclaimer: '*数据仅供参考，因计算复杂，显示内容可能存在误差或延迟',
    },
    en: {
        stonks_today_profit_title: 'Today’s Profit',
        stonks_beginning_asset: 'Beginning Assets',
        stonks_ending_asset: 'Ending Assets',
        stonks_net_inflow_asset: 'Net Inflow Assets',
        stonks_deposit: 'Deposit',
        stonks_withdraw: 'Withdraw',
        stonks_other: 'Other',
        stonks_today_profit_formula_1:
            'Profit = Ending Assets - Beginning Assets - Net Inflow Assets',
        stonks_today_profit_formula_2: 'Net Inflow Assets = Deposit + Withdraw + Other',
        stonks_today_profit_disclaimer:
            '*The data is for reference only. Due to the complexity of the calculations, the displayed content may contain errors or delays.',
    },

    ja: {
        stonks_today_profit_title: '本日の損益',
        stonks_beginning_asset: '期初資産',
        stonks_ending_asset: '期末資産',
        stonks_net_inflow_asset: '純流入資産',
        stonks_deposit: '入金',
        stonks_withdraw: '出金',
        stonks_other: 'その他',
        stonks_today_profit_formula_1: '損益 = 期末資産 - 期初資産 - 純流入資産',
        stonks_today_profit_formula_2: '純流入資産 = 入金 + 出金 + その他',
        stonks_today_profit_disclaimer:
            '※データは参考用です。計算が複雑なため、表示内容に誤差や遅延が生じる場合があります。',
    },

    ko: {
        stonks_today_profit_title: '오늘 수익',
        stonks_beginning_asset: '기초 자산',
        stonks_ending_asset: '기말 자산',
        stonks_net_inflow_asset: '순유입 자산',
        stonks_deposit: '입금',
        stonks_withdraw: '출금',
        stonks_other: '기타',
        stonks_today_profit_formula_1: '수익 = 기말 자산 - 기초 자산 - 순유입 자산',
        stonks_today_profit_formula_2: '순유입 자산 = 입금 + 출금 + 기타',
        stonks_today_profit_disclaimer:
            '*데이터는 참고용입니다. 계산이 복잡하므로 표시 내용에 오차 또는 지연이 있을 수 있습니다.',
    },

    ru: {
        stonks_today_profit_title: 'Прибыль за сегодня',
        stonks_beginning_asset: 'Начальные активы',
        stonks_ending_asset: 'Конечные активы',
        stonks_net_inflow_asset: 'Чистый приток активов',
        stonks_deposit: 'Пополнение',
        stonks_withdraw: 'Вывод',
        stonks_other: 'Прочее',
        stonks_today_profit_formula_1:
            'Прибыль = Конечные активы - Начальные активы - Чистый приток активов',
        stonks_today_profit_formula_2: 'Чистый приток активов = Пополнение + Вывод + Прочее',
        stonks_today_profit_disclaimer:
            '*Данные приведены только для справки. Из-за сложности расчётов отображаемая информация может содержать отклонения или задержки.',
    },

    es: {
        stonks_today_profit_title: 'Ganancia de hoy',
        stonks_beginning_asset: 'Activos iniciales',
        stonks_ending_asset: 'Activos finales',
        stonks_net_inflow_asset: 'Activos netos de entrada',
        stonks_deposit: 'Depósito',
        stonks_withdraw: 'Retiro',
        stonks_other: 'Otros',
        stonks_today_profit_formula_1:
            'Ganancia = Activos finales - Activos iniciales - Activos netos de entrada',
        stonks_today_profit_formula_2: 'Activos netos de entrada = Depósito + Retiro + Otros',
        stonks_today_profit_disclaimer:
            '*Los datos son solo de referencia. Debido a la complejidad del cálculo, el contenido mostrado puede presentar desviaciones o retrasos.',
    },

    pt: {
        stonks_today_profit_title: 'Lucro de hoje',
        stonks_beginning_asset: 'Ativos iniciais',
        stonks_ending_asset: 'Ativos finais',
        stonks_net_inflow_asset: 'Ativos líquidos de entrada',
        stonks_deposit: 'Depósito',
        stonks_withdraw: 'Saque',
        stonks_other: 'Outros',
        stonks_today_profit_formula_1:
            'Lucro = Ativos finais - Ativos iniciais - Ativos líquidos de entrada',
        stonks_today_profit_formula_2: 'Ativos líquidos de entrada = Depósito + Saque + Outros',
        stonks_today_profit_disclaimer:
            '*Os dados são apenas para referência. Devido à complexidade do cálculo, o conteúdo exibido pode apresentar desvios ou atrasos.',
    },

    th: {
        stonks_today_profit_title: 'กำไรวันนี้',
        stonks_beginning_asset: 'สินทรัพย์ต้นงวด',
        stonks_ending_asset: 'สินทรัพย์ปลายงวด',
        stonks_net_inflow_asset: 'สินทรัพย์ไหลเข้าสุทธิ',
        stonks_deposit: 'ฝาก',
        stonks_withdraw: 'ถอน',
        stonks_other: 'อื่น ๆ',
        stonks_today_profit_formula_1:
            'กำไร = สินทรัพย์ปลายงวด - สินทรัพย์ต้นงวด - สินทรัพย์ไหลเข้าสุทธิ',
        stonks_today_profit_formula_2: 'สินทรัพย์ไหลเข้าสุทธิ = ฝาก + ถอน + อื่น ๆ',
        stonks_today_profit_disclaimer:
            '*ข้อมูลนี้ใช้สำหรับอ้างอิงเท่านั้น เนื่องจากการคำนวณมีความซับซ้อน เนื้อหาที่แสดงอาจมีความคลาดเคลื่อนหรือล่าช้า',
    },

    vi: {
        stonks_today_profit_title: 'Lợi nhuận hôm nay',
        stonks_beginning_asset: 'Tài sản đầu kỳ',
        stonks_ending_asset: 'Tài sản cuối kỳ',
        stonks_net_inflow_asset: 'Tài sản ròng nạp vào',
        stonks_deposit: 'Nạp tiền',
        stonks_withdraw: 'Rút tiền',
        stonks_other: 'Khác',
        stonks_today_profit_formula_1:
            'Lợi nhuận = Tài sản cuối kỳ - Tài sản đầu kỳ - Tài sản ròng nạp vào',
        stonks_today_profit_formula_2: 'Tài sản ròng nạp vào = Nạp tiền + Rút tiền + Khác',
        stonks_today_profit_disclaimer:
            '*Dữ liệu chỉ mang tính tham khảo. Do việc tính toán phức tạp, nội dung hiển thị có thể có sai lệch hoặc chậm trễ.',
    },
}

export default translations
