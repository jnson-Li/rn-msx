import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { View, StyleSheet, FlatList, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'

const TermsOfUseModal = (props) => {
    const { openTermsOfUseModal, setOpenTermsOfUseModal } = props
    const content = {
        zh: [
            {
                isMainTitle: true,
                mainTitle: 'MSX 使用条款',
                updateTime: '最近更新时间 2024年8月29日',
            },
            {
                title: '1. 条款接受',
                content: [
                    '通过访问、浏览或使用本网站（"平台"）及其中提供的任何服务（"服务"），您同意受本使用条款及所有适用法律和法规的约束。如果您不同意，则禁止使用或访问本平台。',
                ],
            },
            {
                title: '2. 资格要求',
                content: [
                    '严格禁止任何根据美国1933年证券法S条例定义的"美国居民/公民"访问本平台和服务。',
                    '这包括但不限于：',
                    '• 美国公民或居民，',
                    '• 根据美国法律成立或组织的实体，',
                    '• 身在美国境内的个人。',
                    '',
                    '使用本平台即表示您声明并保证：',
                    '• 您不是美国居民/公民，',
                    '• 您是在美国境外访问本平台，',
                    '• 您没有使用VPN或其他手段规避地理限制。',
                ],
            },
            {
                title: '3. 非证券发行',
                content: [
                    '本平台提及或提供的代币（"代币"）不是证券、投资合约或任何其他金融工具。',
                    '它们不代表：',
                    '• 任何公司、资产或实体的所有权，',
                    '• 分红权、投票权或利润分享权，',
                    '• 对任何现实世界股票、证券或发行人的任何索赔权。',
                    '',
                    '这些代币仅作为去中心化数字代表，用于信息、教育或实验目的。',
                ],
            },
            {
                title: '4. 风险披露',
                content: [
                    '参与区块链网络和去中心化金融平台存在重大风险，包括但不限于：',
                    '• 资本损失，',
                    '• 市场波动，',
                    '• 监管不确定性，',
                    '• 智能合约漏洞。',
                    '',
                    '您确认并接受使用本平台和服务相关的所有风险。',
                ],
            },
            {
                title: '5. 遵守当地法律',
                content: [
                    '您有责任确保您访问和使用本平台符合您所在司法管辖区的法律法规。',
                    '本平台不保证其内容或服务在所有地点都适当或可用。',
                ],
            },
            {
                title: '6. 责任限制',
                content: [
                    '在法律允许的最大范围内，本平台、其运营商、开发者、关联公司和服务提供商不对因您访问、使用或无法使用本平台或代币而产生的任何直接、间接、附带、特殊、后果性或惩罚性损害承担责任。',
                ],
            },
            {
                title: '7. 条款变更',
                content: [
                    '平台保留随时修改本使用条款的权利，恕不另行通知。继续使用本平台即表示接受更新后的条款。',
                ],
            },
            {
                title: '8. 适用法律',
                content: ['本条款应受英属维尔京群岛法律管辖并按其解释，不考虑其法律冲突原则。'],
            },
            {
                title: '9. 确认声明',
                content: ['通过访问和使用本平台，您明确确认已阅读、理解并同意本使用条款。'],
            },
        ],
        zh_TW: [
            {
                isMainTitle: true,
                mainTitle: 'MSX 使用條款',
                updateTime: '最近更新時間 2024年8月29日',
            },
            {
                title: '1. 條款接受',
                content: [
                    '通過訪問、瀏覽或使用本網站（"平台"）及其中提供的任何服務（"服務"），您同意受本使用條款及所有適用法律和法規的約束。如果您不同意，則禁止使用或訪問本平台。',
                ],
            },
            {
                title: '2. 資格要求',
                content: [
                    '嚴格禁止任何根據美國1933年證券法S條例定義的"美國人士"訪問本平台和服務。',
                    '這包括但不限於：',
                    '• 美國公民或居民，',
                    '• 根據美國法律成立或組織的實體，',
                    '• 身在美國境內的個人。',
                    '',
                    '使用本平台即表示您聲明並保證：',
                    '• 您不是美國人士，',
                    '• 您是在美國境外訪問本平台，',
                    '• 您沒有使用VPN或其他手段規避地理限制。',
                ],
            },
            {
                title: '3. 非證券發行',
                content: [
                    '本平台提及或提供的代幣（"代幣"）不是證券、投資合約或任何其他金融工具。',
                    '它們不代表：',
                    '• 任何公司、資產或實體的所有權，',
                    '• 分紅權、投票權或利潤分享權，',
                    '• 對任何現實世界股票、證券或發行人的任何索賠權。',
                    '',
                    '這些代幣僅作為去中心化數字代表，用於信息、教育或實驗目的。',
                ],
            },
            {
                title: '4. 風險披露',
                content: [
                    '參與區塊鏈網絡和去中心化金融平台存在重大風險，包括但不限於：',
                    '• 資本損失，',
                    '• 市場波動，',
                    '• 監管不確定性，',
                    '• 智能合約漏洞。',
                    '',
                    '您確認並接受使用本平台和服務相關的所有風險。',
                ],
            },
            {
                title: '5. 遵守當地法律',
                content: [
                    '您有責任確保您訪問和使用本平台符合您所在司法管轄區的法律法規。',
                    '本平台不保證其內容或服務在所有地點都適當或可用。',
                ],
            },
            {
                title: '6. 責任限制',
                content: [
                    '在法律允許的最大範圍內，本平台、其運營商、開發者、關聯公司和服務提供商不對因您訪問、使用或無法使用本平台或代幣而產生的任何直接、間接、附帶、特殊、後果性或懲罰性損害承擔責任。',
                ],
            },
            {
                title: '7. 條款變更',
                content: [
                    '平台保留隨時修改本使用條款的權利，恕不另行通知。繼續使用本平台即表示接受更新後的條款。',
                ],
            },
            {
                title: '8. 適用法律',
                content: ['本條款應受英屬維爾京群島法律管轄並按其解釋，不考慮其法律衝突原則。'],
            },
            {
                title: '9. 確認聲明',
                content: ['通過訪問和使用本平台，您明確確認已閱讀、理解並同意本使用條款。'],
            },
        ],
        en: [
            {
                isMainTitle: true,
                mainTitle: 'MSX Terms of Use',
                updateTime: 'Last updated on August 29, 2024',
            },
            {
                title: '1. Acceptance of Terms',
                content: [
                    'By accessing, browsing, or using this website ("Platform") and any services offered herein ("Services"), you agree to be bound by these Terms of Use and all applicable laws and regulations. If you do not agree, you are prohibited from using or accessing the Platform.',
                ],
            },
            {
                title: '2. Eligibility',
                content: [
                    'Access to this Platform and Services is strictly prohibited for any person or entity who is a "U.S. Person" as defined under Regulation S of the United States Securities Act of 1933.',
                    'This includes, but is not limited to:',
                    '• U.S. citizens or residents,',
                    '• Entities incorporated or organized under U.S. laws,',
                    '• InViewiduals physically located within the United States.',
                    '',
                    'By using the Platform, you represent and warrant that:',
                    '• You are not a U.S. Person,',
                    '• You are accessing the Platform outside of the United States,',
                    '• You are not using a VPN or other means to circumvent geographic restrictions.',
                ],
            },
            {
                title: '3. No Offer of Securities',
                content: [
                    'The tokens referenced or available on this Platform ("Tokens") are not securities, investment contracts, or any other financial instruments.',
                    'They do not represent:',
                    '• Ownership in any company, asset, or entity,',
                    '• Rights to Viewidends, voting rights, or profit-sharing,',
                    '• Any claim against any real-world stock, security, or issuer.',
                    '',
                    'The Tokens are solely intended as decentralized digital representations for informational, educational, or experimental purposes.',
                ],
            },
            {
                title: '4. Risk Disclosure',
                content: [
                    'Participation in blockchain networks and decentralized finance platforms carries substantial risks, including but not limited to:',
                    '• Loss of capital,',
                    '• Market volatility,',
                    '• Regulatory uncertainty,',
                    '• Smart contract vulnerabilities.',
                    '',
                    'You acknowledge and accept all risks associated with the use of the Platform and the Services.',
                ],
            },
            {
                title: '5. Compliance with Local Laws',
                content: [
                    'It is your sole responsibility to ensure that your access to and use of this Platform complies with the laws and regulations of your jurisdiction.',
                    'The Platform makes no representations that its content or services are appropriate or available in all locations.',
                ],
            },
            {
                title: '6. Limitation of Liability',
                content: [
                    'To the maximum extent permitted by applicable law, the Platform, its operators, developers, affiliates, and service providers shall not be liable for any direct, indirect, incidental, special, consequential, or punitive damages arising out of your access to, use of, or inability to use the Platform or Tokens.',
                ],
            },
            {
                title: '7. Changes to Terms',
                content: [
                    'The Platform reserves the right to revise these Terms of Use at any time without prior notice. Continued use of the Platform constitutes acceptance of the updated terms.',
                ],
            },
            {
                title: '8. Governing Law',
                content: [
                    'These Terms shall be governed by and construed in accordance with the laws of the British Virgin Islands, without regard to its conflict of law principles.',
                ],
            },
            {
                title: '9. Acknowledgment',
                content: [
                    'By accessing and using this Platform, you expressly acknowledge that you have read, understood, and agreed to these Terms of Use.',
                ],
            },
        ],
        ja: [
            {
                isMainTitle: true,
                mainTitle: 'MSX 利用規約',
                updateTime: '最終更新日: 2024年8月29日',
            },
            {
                title: '1. 規約の承諾',
                content: [
                    '本ウェブサイト（「プラットフォーム」）および本サービス（「サービス」）にアクセス、閲覧、または利用することにより、利用者は本利用規約およびすべての適用される法令や規制に拘束されることに同意するものとします。同意しない場合は、本プラットフォームの利用またはアクセスは禁止されます。',
                ],
            },
            {
                title: '2. 利用資格',
                content: [
                    '米国1933年証券法Regulation Sで定義される「米国居住者」による本プラットフォームおよびサービスへのアクセスは厳禁とします。',
                    'これには以下が含まれますが、これらに限定されません:',
                    '• 米国市民または居住者',
                    '• 米国法に基づいて設立または組織された団体',
                    '• 米国内に物理的に所在する個人',
                    '',
                    '本プラットフォームを利用することにより、利用者は以下を表明し保証するものとします:',
                    '• 米国居住者ではないこと',
                    '• 米国外から本プラットフォームにアクセスしていること',
                    '• 地理的制限を回避するためのVPN等の手段を使用していないこと',
                ],
            },
            {
                title: '3. 証券の提供ではないこと',
                content: [
                    '本プラットフォームで言及または提供されるトークン（「トークン」）は、証券、投資契約その他の金融商品ではありません。',
                    'これらは以下を表すものではありません:',
                    '• いかなる会社、資産または団体の所有権',
                    '• 配当権、議決権または利益分配権',
                    '• 現実の株式、証券または発行者に対するいかなる請求権',
                    '',
                    'これらのトークンは、情報提供、教育または実験目的のための分散型デジタル表現としてのみ意図されています。',
                ],
            },
            {
                title: '4. リスク開示',
                content: [
                    'ブロックチェーンネットワークおよび分散型金融プラットフォームへの参加には、以下のような重大なリスクが伴います:',
                    '• 資本の損失',
                    '• 市場の変動性',
                    '• 規制の不確実性',
                    '• スマートコントラクトの脆弱性',
                    '',
                    '利用者は、本プラットフォームおよびサービスの利用に伴うすべてのリスクを認識し、受諾するものとします。',
                ],
            },
            {
                title: '5. 現地法令の遵守',
                content: [
                    '本プラットフォームへのアクセスおよび利用が利用者の管轄区域の法令に準拠していることを確認する責任は、利用者にあります。',
                    '本プラットフォームは、そのコンテンツまたはサービスがすべての地域で適切または利用可能であることを表明するものではありません。',
                ],
            },
            {
                title: '6. 責任の制限',
                content: [
                    '適用される法律の最大限の範囲において、本プラットフォーム、その運営者、開発者、関連会社およびサービスプロバイダーは、本プラットフォームまたはトークンの利用、アクセス、または利用不能から生じる直接的、間接的、偶発的、特別、結果的または懲罰的損害について一切の責任を負いません。',
                ],
            },
            {
                title: '7. 規約の変更',
                content: [
                    '本プラットフォームは、事前の通知なしにいつでも本利用規約を改訂する権利を留保します。改訂後の規約は、本プラットフォームの継続的な利用により承諾されたものとみなされます。',
                ],
            },
            {
                title: '8. 準拠法',
                content: [
                    '本規約は、英領バージン諸島の法律に準拠し、その法律に従って解釈されるものとします。',
                ],
            },
            {
                title: '9. 確認事項',
                content: [
                    '本プラットフォームにアクセスし利用することにより、利用者は本利用規約を読み、理解し、同意したことを明示的に確認するものとします。',
                ],
            },
        ],
        ko: [
            {
                isMainTitle: true,
                mainTitle: 'MSX 이용 약관',
                updateTime: '최종 업데이트: 2024년 8월 29일',
            },
            {
                title: '1. 약관 동의',
                content: [
                    '본 웹사이트("플랫폼") 및 여기에서 제공되는 서비스("서비스")에 접속, 탐색 또는 이용함으로써 귀하는 본 이용 약관 및 모든 적용 가능한 법률과 규정에 구속되는 데 동의합니다. 동의하지 않는 경우 플랫폼 사용 또는 접근이 금지됩니다.',
                ],
            },
            {
                title: '2. 이용 자격',
                content: [
                    '미국 1933년 증권법 Regulation S에 정의된 "미국인"의 본 플랫폼 및 서비스 접근은 엄격히 금지됩니다.',
                    '이는 다음을 포함하되 이에 국한되지 않습니다:',
                    '• 미국 시민 또는 거주자',
                    '• 미국 법률에 따라 설립 또는 조직된 단체',
                    '• 미국 내에 물리적으로 위치한 개인',
                    '',
                    '플랫폼 사용 시 귀하는 다음을 진술하고 보증합니다:',
                    '• 귀하는 미국인이 아님',
                    '• 미국 외부에서 플랫폼에 접근 중임',
                    '• 지리적 제한을 우회하기 위해 VPN 등의 수단을 사용하지 않음',
                ],
            },
            {
                title: '3. 증권 제공 아님',
                content: [
                    '본 플랫폼에서 언급되거나 제공되는 토큰("토큰")은 증권, 투자 계약 또는 기타 금융 상품이 아닙니다.',
                    '이는 다음을 나타내지 않습니다:',
                    '• 회사, 자산 또는 단체의 소유권',
                    '• 배당권, 의결권 또는 이익 분배권',
                    '• 실제 주식, 증권 또는 발행인에 대한 청구권',
                    '',
                    '이 토큰들은 정보 제공, 교육 또는 실험 목적의 탈중앙화 디지털 표현으로만 의도되었습니다.',
                ],
            },
            {
                title: '4. 위험 공시',
                content: [
                    '블록체인 네트워크 및 탈중앙화 금융 플랫폼 참여에는 상당한 위험이 따릅니다:',
                    '• 자본 손실',
                    '• 시장 변동성',
                    '• 규제 불확실성',
                    '• 스마트 계약 취약점',
                    '',
                    '귀하는 플랫폼 및 서비스 사용과 관련된 모든 위험을 인지하고 수락합니다.',
                ],
            },
            {
                title: '5. 현지 법률 준수',
                content: [
                    '귀하는 본 플랫폼 접근 및 사용이 귀하의 관할권 법률 및 규정을 준수하는지 확인할 단독 책임이 있습니다.',
                    '플랫폼은 콘텐츠 또는 서비스가 모든 지역에서 적절하거나 이용 가능함을 보장하지 않습니다.',
                ],
            },
            {
                title: '6. 책임 제한',
                content: [
                    '적용 가능한 법률이 허용하는 최대 한도 내에서 플랫폼, 운영자, 개발자, 제휴사 및 서비스 제공자는 플랫폼 또는 토큰의 접근, 사용 또는 사용 불능으로 인한 직접적, 간접적, 부수적, 특수, 결과적 또는 징벌적 손해에 대해 책임을 지지 않습니다.',
                ],
            },
            {
                title: '7. 약관 변경',
                content: [
                    '플랫폼은 사전 통지 없이 언제든지 본 이용 약관을 수정할 권리를 보유합니다. 수정된 약관은 플랫폼의 지속적인 사용으로 인해 수락된 것으로 간주됩니다.',
                ],
            },
            {
                title: '8. 준거법',
                content: ['본 약관은 영국령 버진아일랜드 법률에 의해 규율되고 해석됩니다.'],
            },
            {
                title: '9. 확인 사항',
                content: [
                    '본 플랫폼에 접근하고 사용함으로써 귀하는 본 이용 약관을 읽고 이해하며 동의했음을 명시적으로 확인합니다.',
                ],
            },
        ],
        ru: [
            {
                isMainTitle: true,
                mainTitle: 'MSX Условия использования',
                updateTime: 'Последнее обновление: 29 августа 2024 г.',
            },
            {
                title: '1. Принятие условий',
                content: [
                    'Получая доступ, просматривая или используя данный веб-сайт ("Платформа") и любые предлагаемые на нем услуги ("Услуги"), вы соглашаетесь соблюдать настоящие Условия использования и все применимые законы и нормативные акты. В случае несогласия вам запрещено использовать или получать доступ к Платформе.',
                ],
            },
            {
                title: '2. Право на использование',
                content: [
                    'Доступ к данной Платформе и Услугам строго запрещен для любых лиц или организаций, являющихся "лицами США" в соответствии с определением Регламента S Закона США о ценных бумагах 1933 года.',
                    'К ним относятся, но не ограничиваются:',
                    '• Граждане или резиденты США,',
                    '• Организации, зарегистрированные или созданные по законам США,',
                    '• Лица, физически находящиеся на территории США.',
                    '',
                    'Используя Платформу, вы заявляете и гарантируете, что:',
                    '• Вы не являетесь лицом США,',
                    '• Вы получаете доступ к Платформе за пределами США,',
                    '• Вы не используете VPN или другие средства для обхода географических ограничений.',
                ],
            },
            {
                title: '3. Не предложение ценных бумаг',
                content: [
                    'Токены, упоминаемые или доступные на данной Платформе ("Токены"), не являются ценными бумагами, инвестиционными контрактами или любыми другими финансовыми инструментами.',
                    'Они не представляют:',
                    '• Право собственности на какую-либо компанию, актив или организацию,',
                    '• Право на дивиденды, голосование или участие в прибыли,',
                    '• Какие-либо требования к реальным акциям, ценным бумагам или эмитентам.',
                    '',
                    'Токены предназначены исключительно как децентрализованные цифровые представления для информационных, образовательных или экспериментальных целей.',
                ],
            },
            {
                title: '4. Раскрытие рисков',
                content: [
                    'Участие в блокчейн-сетях и децентрализованных финансовых платформах сопряжено со значительными рисками, включая, помимо прочего:',
                    '• Потерю капитала,',
                    '• Волатильность рынка,',
                    '• Регуляторную неопределенность,',
                    '• Уязвимости смарт-контрактов.',
                    '',
                    'Вы признаете и принимаете все риски, связанные с использованием Платформы и Услуг.',
                ],
            },
            {
                title: '5. Соблюдение местных законов',
                content: [
                    'Вы несете единоличную ответственность за обеспечение соответствия вашего доступа и использования данной Платформы законам и нормативным актам вашей юрисдикции.',
                    'Платформа не гарантирует, что ее содержание или услуги подходят или доступны во всех местах.',
                ],
            },
            {
                title: '6. Ограничение ответственности',
                content: [
                    'В максимальной степени, разрешенной применимым законодательством, Платформа, ее операторы, разработчики, аффилированные лица и поставщики услуг не несут ответственности за любые прямые, косвенные, случайные, особые, косвенные или штрафные убытки, возникающие в результате вашего доступа, использования или невозможности использования Платформы или Токенов.',
                ],
            },
            {
                title: '7. Изменения условий',
                content: [
                    'Платформа оставляет за собой право пересматривать настоящие Условия использования в любое время без предварительного уведомления. Продолжение использования Платформы означает принятие обновленных условий.',
                ],
            },
            {
                title: '8. Применимое право',
                content: [
                    'Настоящие Условия регулируются и толкуются в соответствии с законодательством Британских Виргинских островов, без учета принципов коллизионного права.',
                ],
            },
            {
                title: '9. Подтверждение',
                content: [
                    'Получая доступ и используя данную Платформу, вы прямо подтверждаете, что прочитали, поняли и согласны с настоящими Условиями использования.',
                ],
            },
        ],
        es: [
            {
                isMainTitle: true,
                mainTitle: 'Términos de Uso de MSX',
                updateTime: 'Última actualización el 29 de agosto de 2024',
            },
            {
                title: '1. Aceptación de los Términos',
                content: [
                    'Al acceder, navegar o utilizar este sitio web ("Plataforma") y cualquier servicio ofrecido aquí ("Servicios"), usted acepta estar vinculado por estos Términos de Uso y todas las leyes y regulaciones aplicables. Si no está de acuerdo, se le prohíbe utilizar o acceder a la Plataforma.',
                ],
            },
            {
                title: '2. Elegibilidad',
                content: [
                    'El acceso a esta Plataforma y Servicios está estrictamente prohibido para cualquier persona o entidad que sea un "Persona de EE.UU." según lo definido en la Regulación S de la Ley de Valores de 1933 de los Estados Unidos.',
                    'Esto incluye, pero no se limita a:',
                    '• Ciudadanos o residentes de EE.UU.,',
                    '• Entidades incorporadas u organizadas bajo las leyes de EE.UU.,',
                    '• Personas físicamente ubicadas dentro de los Estados Unidos.',
                    '',
                    'Al utilizar la Plataforma, usted declara y garantiza que:',
                    '• No es una Persona de EE.UU.,',
                    '• Está accediendo a la Plataforma desde fuera de los Estados Unidos,',
                    '• No está utilizando una VPN u otros medios para eludir restricciones geográficas.',
                ],
            },
            {
                title: '3. No Oferta de Valores',
                content: [
                    'Los tokens mencionados o disponibles en esta Plataforma ("Tokens") no son valores, contratos de inversión ni ningún otro instrumento financiero.',
                    'No representan:',
                    '• Propiedad en ninguna empresa, activo o entidad,',
                    '• Derechos a Viewidendos, votos o participación en ganancias,',
                    '• Ninguna reclamación contra ninguna acción, valor o emisor del mundo real.',
                    '',
                    'Los Tokens están destinados únicamente como representaciones digitales descentralizadas con fines informativos, educativos o experimentales.',
                ],
            },
            {
                title: '4. Viewulgación de Riesgos',
                content: [
                    'La participación en redes blockchain y plataformas de finanzas descentralizadas conlleva riesgos sustanciales, incluidos pero no limitados a:',
                    '• Pérdida de capital,',
                    '• Volatilidad del mercado,',
                    '• Incertidumbre regulatoria,',
                    '• Vulnerabilidades en contratos inteligentes.',
                    '',
                    'Usted reconoce y acepta todos los riesgos asociados con el uso de la Plataforma y los Servicios.',
                ],
            },
            {
                title: '5. Cumplimiento con las Leyes Locales',
                content: [
                    'Es su única responsabilidad asegurarse de que su acceso y uso de esta Plataforma cumplan con las leyes y regulaciones de su jurisdicción.',
                    'La Plataforma no declara que su contenido o servicios sean apropiados o estén disponibles en todas las ubicaciones.',
                ],
            },
            {
                title: '6. Limitación de Responsabilidad',
                content: [
                    'En la máxima medida permitida por la ley aplicable, la Plataforma, sus operadores, desarrolladores, afiliados y proveedores de servicios no serán responsables por ningún daño directo, indirecto, incidental, especial, consecuente o punitivo derivado de su acceso, uso o incapacidad para usar la Plataforma o los Tokens.',
                ],
            },
            {
                title: '7. Cambios a los Términos',
                content: [
                    'La Plataforma se reserva el derecho de revisar estos Términos de Uso en cualquier momento sin previo aviso. El uso continuado de la Plataforma constituye aceptación de los términos actualizados.',
                ],
            },
            {
                title: '8. Ley Aplicable',
                content: [
                    'Estos Términos se regirán e interpretarán de acuerdo con las leyes de las Islas Vírgenes Británicas, sin considerar sus principios de conflicto de leyes.',
                ],
            },
            {
                title: '9. Aceptación',
                content: [
                    'Al acceder y utilizar esta Plataforma, usted reconoce expresamente que ha leído, entendido y aceptado estos Términos de Uso.',
                ],
            },
        ],
        pt: [
            {
                isMainTitle: true,
                mainTitle: 'Termos de Uso do MSX',
                updateTime: 'Última atualização em 29 de agosto de 2024',
            },
            {
                title: '1. Aceitação dos Termos',
                content: [
                    'Ao acessar, navegar ou utilizar este site ("Plataforma") e qualquer serviço oferecido aqui ("Serviços"), você concorda em ficar vinculado por estes Termos de Uso e todas as leis e regulamentos aplicáveis. Se não concordar, está proibido de utilizar ou acessar a Plataforma.',
                ],
            },
            {
                title: '2. Elegibilidade',
                content: [
                    'O acesso a esta Plataforma e Serviços é estritamente proibido para qualquer pessoa ou entidade que seja uma "Pessoa dos EUA" conforme definido na Regulamentação S da Lei de Valores Mobiliários de 1933 dos Estados Unidos.',
                    'Isso inclui, mas não se limita a:',
                    '• Cidadãos ou residentes dos EUA,',
                    '• Entidades incorporadas ou organizadas sob as leis dos EUA,',
                    '• InViewíduos fisicamente localizados nos Estados Unidos.',
                    '',
                    'Ao utilizar a Plataforma, você declara e garante que:',
                    '• Não é uma Pessoa dos EUA,',
                    '• Está acessando a Plataforma de fora dos Estados Unidos,',
                    '• Não está utilizando uma VPN ou outros meios para contornar restrições geográficas.',
                ],
            },
            {
                title: '3. Nenhuma Oferta de Valores',
                content: [
                    'Os tokens mencionados ou disponíveis nesta Plataforma ("Tokens") não são valores, contratos de investimento ou qualquer outro instrumento financeiro.',
                    'Eles não representam:',
                    '• Propriedade em qualquer empresa, ativo ou entidade,',
                    '• Direitos a Viewidendos, votos ou participação nos lucros,',
                    '• Nenhuma reivindicação contra qualquer ação, valor ou emissor do mundo real.',
                    '',
                    'Os Tokens destinam-se exclusivamente a representações digitais descentralizadas com fins informativos, educacionais ou experimentais.',
                ],
            },
            {
                title: '4. Viewulgação de Riscos',
                content: [
                    'A participação em redes blockchain e plataformas de finanças descentralizadas acarreta riscos substanciais, incluindo, mas não se limitando a:',
                    '• Perda de capital,',
                    '• Volatilidade do mercado,',
                    '• Incerteza regulatória,',
                    '• Vulnerabilidades em contratos inteligentes.',
                    '',
                    'Você reconhece e aceita todos os riscos associados ao uso da Plataforma e dos Serviços.',
                ],
            },
            {
                title: '5. Conformidade com as Leis Locais',
                content: [
                    'É de sua exclusiva responsabilidade garantir que seu acesso e uso desta Plataforma estejam em conformidade com as leis e regulamentos de sua jurisdição.',
                    'A Plataforma não declara que seu conteúdo ou serviços sejam apropriados ou estejam disponíveis em todos os locais.',
                ],
            },
            {
                title: '6. Limitação de Responsabilidade',
                content: [
                    'Na máxima extensão permitida pela lei aplicável, a Plataforma, seus operadores, desenvolvedores, afiliados e provedores de serviços não serão responsáveis por nenhum dano direto, indireto, incidental, especial, consequente ou punitivo decorrente de seu acesso, uso ou incapacidade de usar a Plataforma ou os Tokens.',
                ],
            },
            {
                title: '7. Alterações nos Termos',
                content: [
                    'A Plataforma se reserva o direito de revisar estes Termos de Uso a qualquer momento sem aviso prévio. O uso contínuo da Plataforma constitui aceitação dos termos atualizados.',
                ],
            },
            {
                title: '8. Lei Aplicável',
                content: [
                    'Estes Termos serão regidos e interpretados de acordo com as leis das Ilhas Virgens Britânicas, sem considerar seus princípios de conflito de leis.',
                ],
            },
            {
                title: '9. Aceitação',
                content: [
                    'Ao acessar e utilizar esta Plataforma, você reconhece expressamente que leu, entendeu e concordou com estes Termos de Uso.',
                ],
            },
        ],
    }
    const { t, i18n } = useTranslation()
    const data = content[i18n.language || 'en']

    return (
        <SafeAreaView edges={['bottom']}>
            <ScrollView nestedScrollEnabled>
                {data.map((section, index) => (
                    <View key={index}>
                        {section.isMainTitle ? (
                            <View>
                                <AppText className="text-[28px] font-bold text-[--color-text]" fontFamily="bold">
                                    {section.mainTitle}
                                </AppText>
                                <AppText className="text-[--color-text-subtle]" fontFamily="regular">
                                    {section.updateTime}
                                </AppText>
                            </View>
                        ) : (
                            <View>
                                <AppText className="text-[16px] font-bold mb-[12px] mt-[20px] text-[--color-text]" fontFamily="bold">
                                    {section.title}
                                </AppText>
                                {section.content.map((text, idx) => (
                                    <AppText
                                        key={idx}
                                        className={`text-[--color-text-weak] ${
                                            text.includes('•') ? '' : 'mb-[20px]'
                                        }`}
                                        fontFamily="regular"
                                    >
                                        {text}
                                    </AppText>
                                ))}
                            </View>
                        )}
                    </View>
                ))}
                <View className="flex items-center justify-center w-full h-32"></View>
            </ScrollView>
        </SafeAreaView>
    )
}
export default TermsOfUseModal
