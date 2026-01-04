import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    ScrollView,
} from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'

// 多语言数据
const content = {
    zh: [
        {
            isMainTitle: true,
            mainTitle: 'MSX 服务条款',
            updateTime: '最近更新时间 2024年8月29日',
        },
        {
            title: '1. 接受条款与主体说明',
            content: [
                '1.1 协议达成： 通过访问或使用 MSX 协议（以下简称“本平台”），您确认已阅读、理解并同意受本服务条款（以下简称“条款”）约束。 ',
                '1.2 主体声明：本平台由 MSX HOLDING LLC.（一家根据美国法律设立的公司）作为App Store开发者账户持有者和名义发布主体；其关联方 MYSTONKS HOLDING LTD.（一家根据加拿大法律设立的公司）作为实际服务提供者，负责本平台的开发、运营、维护、用户支持及所有相关服务。用户与 MYSTONKS HOLDING LTD. 建立服务关系，所有收入（扣除平台佣金后）归属 MYSTONKS HOLDING LTD.，并适用加拿大法律及税务规定。 ',
            ],
        },
        {
            title: '2. 服务描述',
            content: [
                'MSX 是一个完全去中心化的开源协议，旨在通过智能合约提供点对点（P2P）数字资产交易服务。您理解并同意：',
                '• 非托管性质：MSX 不托管、控制或保管用户的加密资产，用户需通过自托管钱包管理私钥；',
                '• 无中介角色：所有交易均由用户直接通过区块链网络执行，本平台不参与交易撮合或资金处理；',
                '• 技术风险：智能合约代码已开源并经过审计，但仍可能存在未被发现的漏洞，使用本协议即视为您自愿承担相关风险。',
            ],
        },
        {
            title: '3. 用户资格与受限司法管辖区',
            content: [
                '您在访问或使用本平台时，必须满足以下条件并作出合规声明：',
                '3.1 法定年龄： 您已达到所在地法律规定的法定成年年龄（通常为 18 周岁以上）。',
                '3.2 禁入区域声明： 本平台明确不对以下国家或地区的居民、公民或在该地设立的法律实体提供服务：',
                '美国 (United States)；',
                '加拿大 (Canada)；',
                '中国香港 (Hong Kong, China)；',
                '受制裁地区： 任何被联合国、美国财政部海外资产控制办公室（OFAC）、或相关国际组织列入制裁名单的国家或地区（包括但不限于朝鲜、伊朗、叙利亚、古巴、克里米亚地区等）。 ',
                '3.3 合规义务： 您不是代表上述受限地区的人员使用本平台。您承诺不通过使用 VPN、代理服务器等技术手段绕过本平台的地理位置限制。',
            ],
        },
        {
            title: '4. 用户责任',
            content: [
                '4.1 资产安全：您需自行负责钱包私钥、助记词及其他身份验证信息的保密，MSX 对因私钥泄露、丢失或被盗导致的资产损失不承担责任。',
                '4.2 合规义务：您需确保交易行为符合所在国家/地区的法律法规，包括但不限于申报税务、遵守资本管制政策等。',
                '4.3 禁止行为：您不得通过本平台从事以下活动：',
                '• 干扰协议智能合约的正常运行；',
                '• 利用漏洞进行套利、攻击或欺诈；',
                '• 传播恶意代码或实施网络犯罪。',
            ],
        },
        {
            title: '5. 免责声明',
            content: [
                '5.1 “按现状”提供：MSX 协议及相关服务均以“现状”提供，不提供任何形式的明示或默示保证（包括但不限于适用性、安全性或连续性）。',
                '5.2 责任限制：因以下原因导致的损失，MSX 及其开发者、贡献者不承担责任：',
                '• 智能合约漏洞或区块链网络故障；',
                '• 市场价格波动或交易决策失误；',
                '• 政府监管行动或法律法规变更。',
                '5.3 第三方风险：本平台可能集成第三方服务（如预言机、跨链桥），此类服务的风险由用户自行承担。',
            ],
        },
        {
            title: '6. 知识产权',
            content: [
                '6.1 MSX 的智能合约代码、品牌标识及文档内容均受版权和商标法保护，未经书面许可不得用于商业目的。',
                '6.2 用户可自由访问、分叉或修改开源代码，但需遵守相关开源许可证条款（如 MIT、GPL）。',
            ],
        },
        {
            title: '7. 协议修改与终止',
            content: [
                '7.1 MSX 保留随时修改本条款的权利，更新后的条款将通过平台公告或GitHub仓库发布，继续使用服务视为接受修订内容。',
                '7.2 用户可随时停止使用本平台，但已执行的链上交易不可撤销。',
            ],
        },
        {
            title: '8. 管辖法律与争议解决',
            content: [
                '8.1 本条款受英属维京群岛法律管辖，排除其冲突法规则。',
                '8.2 任何争议应优先通过友好协商解决；协商不成时，双方同意提交至英属维京群岛仲裁机构或法院解决。',
            ],
        },
        {
            title: '9. 其他',
            content: [
                '9.1 本条款中无效条款不影响其余条款效力。',
                '9.2 本条款未明示的权利由 MSX 保留。',
            ],
        },
    ],
    zh_TW: [
        {
            isMainTitle: true,
            mainTitle: 'MSX 服務條款',
            updateTime: '最後更新於 2024 年 8 月 29 日',
        },
        {
            title: '1. 條款接受與主體揭露',
            content: [
                '1.1 條款接受：當您存取或使用 MSX 協議（以下稱「平台」）時，即表示您已閱讀、理解並同意受本服務條款（以下稱「條款」）之約束。',
                '1.2 主體揭露：本平台由 MSX HOLDING LLC（依美國法律設立之公司）名義持有並作為 App Store 開發者帳戶主體發布。其關係企業 MYSTONKS HOLDING LTD.（依加拿大法律設立）為實際服務提供者，負責平台之開發、營運、維護、用戶支援及所有相關服務。您使用本平台即與 MYSTONKS HOLDING LTD. 建立服務關係。扣除平台手續費後之所有收益均歸 MYSTONKS HOLDING LTD. 所有，並受加拿大法律及稅務法規之規範。',
            ],
        },
        {
            title: '2. 服務說明',
            content: [
                'MSX 為一完全去中心化之開源協議，透過智慧合約提供點對點（P2P）數位資產交易服務。您理解並同意：',
                '• 非託管性質：MSX 不保管、控制或持有用戶之加密資產，用戶須透過自我託管錢包自行管理私鑰；',
                '• 非中介角色：所有交易皆由用戶透過區塊鏈網路直接執行，平台不參與撮合或資金處理；',
                '• 技術風險：智慧合約程式碼雖為開源並已審計，仍可能存在未被發現之漏洞，您自願承擔使用本協議所衍生之相關風險。',
            ],
        },
        {
            title: '3. 使用者資格與限制司法轄區',
            content: [
                '存取或使用本平台時，您必須符合以下條件並作出合規聲明：',
                '3.1 法定年齡：您已達居住司法轄區所規定之法定成年年齡（通常為年滿 18 歲）。',
                '3.2 限制司法轄區：本平台不向以下國家或地區之居民、公民或於該等地區設立之法人提供服務：',
                '• 美國；',
                '• 加拿大；',
                '• 中國香港；',
                '• 受制裁地區：任何列入聯合國、美國財政部外國資產管制辦公室（OFAC）或其他相關國際組織制裁名單之國家或地區（包括但不限於北韓、伊朗、敘利亞、古巴及克里米亞地區）。',
                '3.3 合規義務：您聲明並保證，未代表上述限制地區之任何個人或實體使用本平台，並承諾不透過 VPN、代理伺服器或其他技術手段規避平台之地理限制。',
            ],
        },
        {
            title: '4. 使用者責任',
            content: [
                '4.1 資產安全：錢包私鑰、助記詞及其他驗證資訊之保管完全由您自行負責。因私鑰洩露、遺失或遭竊所致之資產損失，MSX 概不負責。',
                '4.2 合規義務：您應確保自身交易行為符合您所在國家或地區之相關法律法規，包括但不限於稅務申報及資本管制規定。',
                '4.3 禁止行為：您不得於平台上從事以下行為：',
                '• 干擾協議智慧合約之正常運作；',
                '• 利用漏洞進行套利、攻擊或詐欺行為；',
                '• 散布惡意程式碼或從事網路犯罪行為。',
            ],
        },
        {
            title: '5. 免責聲明',
            content: [
                '5.1 「現狀提供」：MSX 協議及相關服務係按「現狀」提供，不提供任何明示或默示之保證（包括但不限於適用性、安全性或持續性）。',
                '5.2 責任限制：因下列原因所致之損失，MSX 及其開發者／貢獻者不承擔任何責任：',
                '• 智慧合約漏洞或區塊鏈網路故障；',
                '• 市場價格波動或交易決策錯誤；',
                '• 政府監管行為或法律法規之變更。',
                '5.3 第三方風險：平台可能整合第三方服務（如預言機、跨鏈橋），相關風險由使用者自行承擔。',
            ],
        },
        {
            title: '6. 智慧財產權',
            content: [
                '6.1 MSX 之智慧合約程式碼、品牌標誌及相關文件受著作權及商標法保護，未經書面許可不得作商業用途。',
                '6.2 使用者得自由存取、分叉或修改開源程式碼，但須遵守相關開源授權條款（如 MIT、GPL）。',
            ],
        },
        {
            title: '7. 條款修改與終止',
            content: [
                '7.1 MSX 保留隨時修改本條款之權利。更新後之條款將透過平台公告或 GitHub 儲存庫發布，持續使用即視為接受修訂後之條款。',
                '7.2 使用者得隨時停止使用平台，但已於鏈上執行之交易不可撤銷。',
            ],
        },
        {
            title: '8. 準據法與爭議解決',
            content: [
                '8.1 本條款受英屬維京群島法律管轄，並排除其法律衝突規則。',
                '8.2 任何爭議應優先透過協商解決；協商不成時，雙方同意將爭議提交英屬維京群島之仲裁機構或法院。',
            ],
        },
        {
            title: '9. 其他',
            content: [
                '9.1 本條款任何條款之無效，不影響其餘條款之效力。',
                '9.2 本條款未明示授予之權利，均由 MSX 保留。',
            ],
        },
    ],
    en: [
        {
            isMainTitle: true,
            mainTitle: 'MSX Terms of Service',
            updateTime: 'Last updated on August 29, 2024',
        },
        {
            title: '1. Terms Acceptance and Entity Disclosure',
            content: [
                '1.1 Acceptance of Terms: By accessing or using the MSX Protocol (hereinafter referred to as "the Platform"), you acknowledge that you have read, understood, and agreed to be bound by these Terms of Service (hereinafter referred to as "the Terms").',
                '1.2 Entity Disclosure: The Platform is held and nominally published by MSX HOLDING LLC. (a company incorporated under the laws of the United States) as the App Store developer account holder. Its affiliate, MYSTONKS HOLDING LTD. (a company incorporated under the laws of Canada), acts as the actual service provider, responsible for the development, operation, maintenance, user support, and all related services of the Platform. By using the Platform, you establish a service relationship with MYSTONKS HOLDING LTD. All revenue (net of platform commissions) belongs to MYSTONKS HOLDING LTD., and this relationship is governed by Canadian laws and tax regulations.',
            ],
        },
        {
            title: '2. Service Description',
            content: [
                'MSX is a fully decentralized open-source protocol designed to provide peer-to-peer (P2P) digital asset trading services through smart contracts. You understand and agree that:',
                "• Non-custodial nature: MSX does not custody, control, or hold users' crypto assets. Users must manage their private keys through self-custody wallets;",
                '• No intermediary role: All transactions are executed directly by users through the blockchain network. The Platform does not participate in transaction matching or fund processing;',
                '• Technical risks: The smart contract code is open-source and audited, but there may still be undiscovered vulnerabilities. By using this protocol, you voluntarily assume the associated risks.',
            ],
        },
        {
            title: '3. User Eligibility and Restricted Jurisdictions',
            content: [
                'When accessing or using the Platform, you must satisfy the following conditions and provide a compliance declaration:',
                '3.1 Legal Age: You have reached the legal age of majority required by your jurisdiction (typically 18 years of age or older).',
                '3.2 Restricted Jurisdictions: The Platform explicitly does not provide services to residents, citizens, or legal entities incorporated in the following countries or regions:',
                '• The United States;',
                '• Canada;',
                '• Hong Kong, China;',
                '• Sanctioned Regions: Any country or region listed on sanctions lists maintained by the United Nations, the U.S. Department of the Treasury’s Office of Foreign Assets Control (OFAC), or other relevant international organizations (including but not limited to North Korea, Iran, Syria, Cuba, and the Crimea region).',
                `3.3 Compliance Obligations: You represent and warrant that you are not using the Platform on behalf of any person or entity from the aforementioned restricted regions. You commit not to bypass the Platform's geographical restrictions through the use of VPNs, proxy servers, or other technical means.`,
            ],
        },
        {
            title: '4. User Responsibilities',
            content: [
                '4.1 Asset security: You are solely responsible for keeping your wallet private keys, mnemonic phrases, and other authentication information confidential. MSX is not liable for any asset loss caused by the leakage, loss, or theft of private keys.',
                '4.2 Compliance obligations: You must ensure that your trading activities comply with the laws and regulations of your country/region, including but not limited to tax reporting and capital control policies.',
                '4.3 Prohibited activities: You must not engage in the following activities on the Platform:',
                "• Disrupting the normal operation of the protocol's smart contracts;",
                '• Exploiting vulnerabilities for arbitrage, attacks, or fraud;',
                '• Spreading malicious code or committing cybercrimes.',
            ],
        },
        {
            title: '5. Disclaimer',
            content: [
                '5.1 "As-is" provision: The MSX protocol and related services are provided "as-is" without any express or implied warranties (including but not limited to suitability, security, or continuity).',
                '5.2 Limitation of liability: MSX and its developers/contributors are not liable for losses caused by:',
                '• Smart contract vulnerabilities or blockchain network failures;',
                '• Market price fluctuations or trading decision errors;',
                '• Government regulatory actions or changes in laws and regulations.',
                '5.3 Third-party risks: The Platform may integrate third-party services (e.g., oracles, cross-chain bridges). The risks associated with such services are borne by the user.',
            ],
        },
        {
            title: '6. Intellectual Property',
            content: [
                '6.1 The smart contract code, brand logos, and documentation of MSX are protected by copyright and trademark laws and may not be used for commercial purposes without written permission.',
                '6.2 Users are free to access, fork, or modify the open-source code, but must comply with the terms of the relevant open-source licenses (e.g., MIT, GPL).',
            ],
        },
        {
            title: '7. Modification and Termination',
            content: [
                '7.1 MSX reserves the right to modify these Terms at any time. Updated Terms will be published through platform announcements or the GitHub repository. Continued use of the services constitutes acceptance of the revised Terms.',
                '7.2 Users may stop using the Platform at any time, but executed on-chain transactions are irreversible.',
            ],
        },
        {
            title: '8. Governing Law and Dispute Resolution',
            content: [
                '8.1 These terms are governed by the laws of the British Virgin Islands, excluding its conflict of laws rules.',
                '8.2 Any disputes shall be resolved amicably through negotiation as a priority; if negotiation fails, both parties agree to submit the dispute to arbitration institutions or courts in the British Virgin Islands.',
            ],
        },
        {
            title: '9. Miscellaneous',
            content: [
                '9.1 The invalidity of any clause in these Terms does not affect the validity of the remaining clauses.',
                '9.2 Rights not expressly granted in these Terms are reserved by MSX.',
            ],
        },
    ],
    ja: [
        {
            isMainTitle: true,
            mainTitle: 'MSX 利用規約',
            updateTime: '最終更新日：2024年8月29日',
        },
        {
            title: '1. 規約への同意および事業体の開示',
            content: [
                '1.1 規約への同意：MSX プロトコル（以下「本プラットフォーム」）にアクセスまたは利用することにより、利用者は本利用規約（以下「本規約」）を読み、理解し、これに拘束されることに同意したものとみなされます。',
                '1.2 事業体の開示：本プラットフォームは、米国法に基づき設立された MSX HOLDING LLC が App Store 開発者アカウントの名義人として保有・公開しています。その関連会社である MYSTONKS HOLDING LTD.（カナダ法に基づき設立）は、実際のサービス提供者として、本プラットフォームの開発、運営、保守、ユーザーサポートおよび関連するすべてのサービスを担当します。本プラットフォームを利用することにより、利用者は MYSTONKS HOLDING LTD. とサービス関係を構築するものとします。プラットフォーム手数料控除後のすべての収益は MYSTONKS HOLDING LTD. に帰属し、本関係はカナダの法律および税制に準拠します。',
            ],
        },
        {
            title: '2. サービス内容',
            content: [
                'MSX は、スマートコントラクトを通じてピア・ツー・ピア（P2P）のデジタル資産取引サービスを提供する、完全に分散化されたオープンソースプロトコルです。利用者は以下を理解し、同意するものとします：',
                '• ノンカストディ型：MSX は利用者の暗号資産を保管、管理、または保持しません。利用者は自己管理型ウォレットを通じて秘密鍵を管理する必要があります；',
                '• 仲介者ではない：すべての取引はブロックチェーンネットワーク上で利用者自身により直接実行され、プラットフォームは取引のマッチングや資金処理には関与しません；',
                '• 技術的リスク：スマートコントラクトのコードはオープンソースで監査されていますが、未発見の脆弱性が存在する可能性があります。本プロトコルの利用により、利用者はこれらのリスクを自ら負うものとします。',
            ],
        },
        {
            title: '3. 利用資格および制限地域',
            content: [
                '本プラットフォームを利用するにあたり、利用者は以下の条件を満たし、コンプライアンスに関する表明を行う必要があります：',
                '3.1 法定年齢：利用者は、居住する法域における法定成年年齢（通常は18歳以上）に達している必要があります。',
                '3.2 制限地域：本プラットフォームは、以下の国または地域の居住者、市民、または当該地域で設立された法人に対してサービスを提供しません：',
                '• アメリカ合衆国；',
                '• カナダ；',
                '• 中国香港；',
                '• 制裁対象地域：国連、米国財務省外国資産管理局（OFAC）またはその他の国際機関の制裁リストに掲載されている国または地域（北朝鮮、イラン、シリア、キューバ、クリミア地域を含みますがこれらに限定されません）。',
                '3.3 コンプライアンス義務：利用者は、上記制限地域の個人または法人を代表して本プラットフォームを利用していないことを表明・保証し、VPN、プロキシサーバー等の技術的手段を用いて地理的制限を回避しないことを約束します。',
            ],
        },
        {
            title: '4. 利用者の責任',
            content: [
                '4.1 資産の安全管理：ウォレットの秘密鍵、リカバリーフレーズおよびその他の認証情報の管理は、すべて利用者自身の責任となります。秘密鍵の漏洩、紛失、盗難による資産損失について、MSX は一切責任を負いません。',
                '4.2 法令遵守：利用者は、自身の取引行為が居住国・地域の法令（税務申告や資本規制を含みますがこれらに限定されません）に準拠していることを保証するものとします。',
                '4.3 禁止行為：利用者は、本プラットフォームにおいて以下の行為を行ってはなりません：',
                '• プロトコルのスマートコントラクトの正常な動作を妨害する行為；',
                '• 脆弱性を利用した裁定取引、攻撃、詐欺行為；',
                '• 悪意あるコードの拡散またはサイバー犯罪行為。',
            ],
        },
        {
            title: '5. 免責事項',
            content: [
                '5.1 現状有姿：MSX プロトコルおよび関連サービスは「現状有姿」で提供され、適合性、安全性、継続性を含むいかなる明示または黙示の保証も行いません。',
                '5.2 責任の制限：以下の事由により生じた損失について、MSX およびその開発者・貢献者は一切責任を負いません：',
                '• スマートコントラクトの脆弱性またはブロックチェーンネットワークの障害；',
                '• 市場価格の変動または取引判断の誤り；',
                '• 政府の規制措置または法令の変更。',
                '5.3 第三者サービスのリスク：本プラットフォームは、オラクルやクロスチェーンブリッジ等の第三者サービスを統合する場合があり、それに伴うリスクは利用者が負担します。',
            ],
        },
        {
            title: '6. 知的財産権',
            content: [
                '6.1 MSX のスマートコントラクトコード、ブランドロゴおよび関連ドキュメントは、著作権法および商標法により保護されており、書面による許可なく商業目的で使用することはできません。',
                '6.2 利用者は、オープンソースコードに自由にアクセス、フォーク、改変することができますが、関連するオープンソースライセンス（MIT、GPL 等）の条件を遵守する必要があります。',
            ],
        },
        {
            title: '7. 規約の変更および利用終了',
            content: [
                '7.1 MSX は、本規約をいつでも変更する権利を留保します。変更後の規約は、プラットフォーム上の告知または GitHub リポジトリを通じて公開され、継続利用は改定後の規約への同意とみなされます。',
                '7.2 利用者はいつでも本プラットフォームの利用を中止できますが、ブロックチェーン上で実行済みの取引は取り消すことができません。',
            ],
        },
        {
            title: '8. 準拠法および紛争解決',
            content: [
                '8.1 本規約は、英領ヴァージン諸島の法律に準拠し、抵触法の規定は適用されません。',
                '8.2 紛争が生じた場合、まず誠意をもって協議により解決を図るものとし、協議が不調に終わった場合は、英領ヴァージン諸島の仲裁機関または裁判所に付託することに双方が同意します。',
            ],
        },
        {
            title: '9. その他',
            content: [
                '9.1 本規約のいずれかの条項が無効と判断された場合でも、他の条項の有効性には影響しません。',
                '9.2 本規約に明示的に付与されていない権利は、すべて MSX に留保されます。',
            ],
        },
    ],
    ko: [
        {
            isMainTitle: true,
            mainTitle: 'MSX 서비스 이용약관',
            updateTime: '최종 업데이트: 2024년 8월 29일',
        },
        {
            title: '1. 약관 동의 및 법인 정보 공개',
            content: [
                '1.1 약관 동의: MSX 프로토콜(이하 “플랫폼”)에 접근하거나 이를 이용함으로써, 귀하는 본 서비스 이용약관(이하 “약관”)을 읽고 이해하였으며 이에 구속되는 것에 동의함을 인정합니다.',
                '1.2 법인 정보 공개: 본 플랫폼은 미국 법률에 따라 설립된 MSX HOLDING LLC가 App Store 개발자 계정 명의자로서 보유 및 명목상 게시합니다. 그 계열사인 MYSTONKS HOLDING LTD.(캐나다 법률에 따라 설립된 회사)는 실제 서비스 제공자로서 플랫폼의 개발, 운영, 유지보수, 사용자 지원 및 모든 관련 서비스를 담당합니다. 귀하는 플랫폼을 이용함으로써 MYSTONKS HOLDING LTD.와 서비스 관계를 형성하게 됩니다. 플랫폼 수수료를 공제한 모든 수익은 MYSTONKS HOLDING LTD.에 귀속되며, 본 관계는 캐나다 법률 및 세법의 적용을 받습니다.',
            ],
        },
        {
            title: '2. 서비스 설명',
            content: [
                'MSX는 스마트 컨트랙트를 통해 P2P 디지털 자산 거래 서비스를 제공하도록 설계된 완전한 탈중앙화 오픈소스 프로토콜입니다. 귀하는 다음 사항을 이해하고 이에 동의합니다:',
                '• 비수탁 구조: MSX는 사용자의 암호화 자산을 보관, 통제 또는 보유하지 않습니다. 사용자는 자체 수탁 지갑을 통해 개인 키를 직접 관리해야 합니다;',
                '• 중개자 역할 부재: 모든 거래는 블록체인 네트워크를 통해 사용자가 직접 실행하며, 플랫폼은 거래 매칭이나 자금 처리에 관여하지 않습니다;',
                '• 기술적 위험: 스마트 컨트랙트 코드는 오픈소스이며 감사를 받았으나, 아직 발견되지 않은 취약점이 존재할 수 있습니다. 본 프로토콜 사용에 따른 위험은 사용자가 자발적으로 부담합니다.',
            ],
        },
        {
            title: '3. 사용자 자격 및 제한 지역',
            content: [
                '플랫폼에 접근하거나 이용함에 있어, 귀하는 다음 조건을 충족하고 준법 선언을 제공해야 합니다:',
                '3.1 법정 연령: 귀하는 거주 관할 지역에서 요구되는 법적 성년 연령(일반적으로 만 18세 이상)에 도달해야 합니다.',
                '3.2 제한 지역: 본 플랫폼은 다음 국가 또는 지역의 거주자, 시민 또는 해당 지역에서 설립된 법인에 서비스를 제공하지 않습니다:',
                '• 미국;',
                '• 캐나다;',
                '• 중국 홍콩;',
                '• 제재 대상 지역: 유엔, 미국 재무부 해외자산통제국(OFAC) 또는 기타 관련 국제기구의 제재 목록에 포함된 모든 국가 또는 지역(북한, 이란, 시리아, 쿠바 및 크림반도를 포함하되 이에 한정되지 않음).',
                '3.3 준법 의무: 귀하는 상기 제한 지역의 개인 또는 법인을 대리하여 플랫폼을 이용하지 않음을 진술 및 보증하며, VPN, 프록시 서버 또는 기타 기술적 수단을 통해 지역 제한을 우회하지 않을 것을 약속합니다.',
            ],
        },
        {
            title: '4. 사용자 책임',
            content: [
                '4.1 자산 보안: 지갑 개인 키, 니모닉 문구 및 기타 인증 정보의 보안 유지는 전적으로 사용자 본인의 책임입니다. 개인 키의 유출, 분실 또는 도난으로 인한 자산 손실에 대해 MSX는 책임을 지지 않습니다.',
                '4.2 준법 의무: 귀하는 세무 신고 및 자본 통제 정책을 포함하되 이에 국한되지 않는, 귀하의 국가 또는 지역의 관련 법률 및 규정을 준수해야 합니다.',
                '4.3 금지 행위: 귀하는 플랫폼에서 다음 행위를 해서는 안 됩니다:',
                '• 프로토콜 스마트 컨트랙트의 정상적인 작동을 방해하는 행위;',
                '• 취약점을 악용한 차익 거래, 공격 또는 사기 행위;',
                '• 악성 코드 유포 또는 사이버 범죄 행위.',
            ],
        },
        {
            title: '5. 면책 조항',
            content: [
                '5.1 “현 상태 제공”: MSX 프로토콜 및 관련 서비스는 “있는 그대로” 제공되며, 적합성, 보안성 또는 지속성을 포함한 어떠한 명시적 또는 묵시적 보증도 제공되지 않습니다.',
                '5.2 책임 제한: 다음 사유로 발생한 손실에 대해 MSX 및 그 개발자/기여자는 책임을 지지 않습니다:',
                '• 스마트 컨트랙트 취약점 또는 블록체인 네트워크 장애;',
                '• 시장 가격 변동 또는 거래 판단 오류;',
                '• 정부 규제 조치 또는 법률 및 규정의 변경.',
                '5.3 제3자 위험: 플랫폼은 오라클, 크로스체인 브리지 등 제3자 서비스를 통합할 수 있으며, 해당 서비스와 관련된 위험은 사용자에게 귀속됩니다.',
            ],
        },
        {
            title: '6. 지식재산권',
            content: [
                '6.1 MSX의 스마트 컨트랙트 코드, 브랜드 로고 및 문서는 저작권 및 상표법의 보호를 받으며, 서면 허가 없이 상업적 목적으로 사용할 수 없습니다.',
                '6.2 사용자는 오픈소스 코드에 자유롭게 접근, 포크 또는 수정할 수 있으나, 관련 오픈소스 라이선스(MIT, GPL 등)의 조건을 준수해야 합니다.',
            ],
        },
        {
            title: '7. 약관 변경 및 종료',
            content: [
                '7.1 MSX는 언제든지 본 약관을 수정할 권리를 보유합니다. 수정된 약관은 플랫폼 공지 또는 GitHub 저장소를 통해 게시되며, 서비스의 계속적인 이용은 수정된 약관에 대한 동의로 간주됩니다.',
                '7.2 사용자는 언제든지 플랫폼 이용을 중단할 수 있으나, 이미 온체인에서 실행된 거래는 취소할 수 없습니다.',
            ],
        },
        {
            title: '8. 준거법 및 분쟁 해결',
            content: [
                '8.1 본 약관은 법률 충돌 규정을 제외하고 영국령 버진아일랜드(BVI) 법률의 적용을 받습니다.',
                '8.2 분쟁이 발생할 경우, 우선적으로 협의를 통해 원만히 해결하며, 협의가 실패할 경우 양 당사자는 영국령 버진아일랜드의 중재 기관 또는 법원에 분쟁을 제출하는 데 동의합니다.',
            ],
        },
        {
            title: '9. 기타',
            content: [
                '9.1 본 약관의 일부 조항이 무효로 판단되더라도, 나머지 조항의 유효성에는 영향을 미치지 않습니다.',
                '9.2 본 약관에 명시적으로 부여되지 않은 권리는 모두 MSX에 유보됩니다.',
            ],
        },
    ],
    ru: [
        {
            isMainTitle: true,
            mainTitle: 'Условия обслуживания MSX',
            updateTime: 'Последнее обновление: 29 августа 2024 г.',
        },
        {
            title: '1. Принятие условий и раскрытие информации о юридическом лице',
            content: [
                '1.1 Принятие условий: Получая доступ к протоколу MSX (далее — «Платформа») или используя его, вы подтверждаете, что прочитали, поняли и согласились соблюдать настоящие Условия обслуживания (далее — «Условия»).',
                '1.2 Раскрытие информации о юридическом лице: Платформа номинально принадлежит и публикуется компанией MSX HOLDING LLC (зарегистрированной в соответствии с законодательством США) в качестве владельца учетной записи разработчика App Store. Ее аффилированная компания MYSTONKS HOLDING LTD. (зарегистрированная в Канаде) является фактическим поставщиком услуг и отвечает за разработку, эксплуатацию, обслуживание, поддержку пользователей и все сопутствующие услуги Платформы. Используя Платформу, вы вступаете в договорные отношения с MYSTONKS HOLDING LTD. Весь доход (за вычетом комиссий платформы) принадлежит MYSTONKS HOLDING LTD. и регулируется законодательством и налоговыми нормами Канады.',
            ],
        },
        {
            title: '2. Описание сервиса',
            content: [
                'MSX — это полностью децентрализованный протокол с открытым исходным кодом, предназначенный для предоставления одноранговых (P2P) услуг торговли цифровыми активами с использованием смарт-контрактов. Вы понимаете и соглашаетесь, что:',
                '• Некостодиальный характер: MSX не хранит, не контролирует и не владеет криптоактивами пользователей. Пользователи самостоятельно управляют своими закрытыми ключами через кошельки самохранения;',
                '• Отсутствие посредничества: Все транзакции выполняются пользователями напрямую через блокчейн-сеть, Платформа не участвует в сопоставлении сделок или обработке средств;',
                '• Технические риски: Несмотря на то, что код смарт-контрактов является открытым и прошел аудит, могут существовать невыявленные уязвимости. Используя данный протокол, вы добровольно принимаете связанные с этим риски.',
            ],
        },
        {
            title: '3. Требования к пользователям и ограниченные юрисдикции',
            content: [
                'Получая доступ к Платформе или используя ее, вы должны соответствовать следующим требованиям и предоставить заявление о соблюдении норм:',
                '3.1 Совершеннолетие: Вы достигли возраста совершеннолетия, установленного в вашей юрисдикции (как правило, 18 лет или старше).',
                '3.2 Ограниченные юрисдикции: Платформа не предоставляет услуги резидентам, гражданам или юридическим лицам, зарегистрированным в следующих странах или регионах:',
                '• Соединенные Штаты Америки;',
                '• Канада;',
                '• Гонконг, Китай;',
                '• Санкционированные регионы: Любые страны или регионы, включенные в санкционные списки ООН, Управления по контролю за иностранными активами Минфина США (OFAC) или других международных организаций (включая, но не ограничиваясь, Северной Кореей, Ираном, Сирией, Кубой и Крымским регионом).',
                '3.3 Обязательства по соблюдению норм: Вы заявляете и гарантируете, что не используете Платформу от имени лиц или организаций из указанных ограниченных регионов и обязуетесь не обходить географические ограничения Платформы с помощью VPN, прокси-серверов или иных технических средств.',
            ],
        },
        {
            title: '4. Обязанности пользователя',
            content: [
                '4.1 Безопасность активов: Вы несете полную ответственность за сохранность своих закрытых ключей, сид-фраз и другой аутентификационной информации. MSX не несет ответственности за утрату активов в результате утечки, потери или кражи закрытых ключей.',
                '4.2 Соблюдение законодательства: Вы обязаны обеспечивать соответствие своей торговой деятельности законодательству вашей страны или региона, включая, но не ограничиваясь, налоговыми обязательствами и валютным контролем.',
                '4.3 Запрещенные действия: Вы не должны осуществлять на Платформе следующие действия:',
                '• Нарушение нормальной работы смарт-контрактов протокола;',
                '• Эксплуатация уязвимостей для арбитража, атак или мошенничества;',
                '• Распространение вредоносного кода или совершение киберпреступлений.',
            ],
        },
        {
            title: '5. Отказ от ответственности',
            content: [
                '5.1 Предоставление «как есть»: Протокол MSX и связанные с ним услуги предоставляются «как есть» без каких-либо явных или подразумеваемых гарантий, включая, но не ограничиваясь, пригодностью, безопасностью или непрерывностью.',
                '5.2 Ограничение ответственности: MSX и его разработчики/участники не несут ответственности за убытки, возникшие вследствие:',
                '• Уязвимостей смарт-контрактов или сбоев блокчейн-сети;',
                '• Колебаний рыночных цен или ошибок торговых решений;',
                '• Регуляторных действий государственных органов или изменений законодательства.',
                '5.3 Риски третьих сторон: Платформа может интегрировать сторонние сервисы (например, оракулы, кроссчейн-мосты), риски которых несет пользователь.',
            ],
        },
        {
            title: '6. Интеллектуальная собственность',
            content: [
                '6.1 Код смарт-контрактов, логотипы бренда и документация MSX защищены авторским правом и законодательством о товарных знаках и не могут использоваться в коммерческих целях без письменного разрешения.',
                '6.2 Пользователи вправе свободно получать доступ, форкать или модифицировать открытый исходный код при условии соблюдения соответствующих лицензий с открытым исходным кодом (например, MIT, GPL).',
            ],
        },
        {
            title: '7. Изменение условий и прекращение использования',
            content: [
                '7.1 MSX оставляет за собой право в любое время изменять настоящие Условия. Обновленные Условия публикуются через объявления Платформы или репозиторий GitHub. Продолжение использования сервиса означает принятие обновленных Условий.',
                '7.2 Пользователи могут прекратить использование Платформы в любое время, однако все транзакции, выполненные в блокчейне, являются необратимыми.',
            ],
        },
        {
            title: '8. Применимое право и разрешение споров',
            content: [
                '8.1 Настоящие Условия регулируются законодательством Британских Виргинских островов, за исключением норм коллизионного права.',
                '8.2 Все споры подлежат приоритетному урегулированию путем переговоров; в случае неудачи стороны соглашаются передать спор в арбитражные органы или суды Британских Виргинских островов.',
            ],
        },
        {
            title: '9. Прочие положения',
            content: [
                '9.1 Признание недействительным любого положения настоящих Условий не влияет на действительность остальных положений.',
                '9.2 Права, прямо не предоставленные настоящими Условиями, сохраняются за MSX.',
            ],
        },
    ],
    es: [
        {
            isMainTitle: true,
            mainTitle: 'Términos de Servicio de MSX',
            updateTime: 'Última actualización: 29 de agosto de 2024',
        },
        {
            title: '1. Aceptación de los Términos y Divulgación de la Entidad',
            content: [
                '1.1 Aceptación de los Términos: Al acceder o utilizar el Protocolo MSX (en adelante, la “Plataforma”), usted reconoce que ha leído, comprendido y aceptado quedar sujeto a estos Términos de Servicio (en adelante, los “Términos”).',
                '1.2 Divulgación de la entidad: La Plataforma es titularidad nominal y publicada por MSX HOLDING LLC (una empresa constituida conforme a las leyes de los Estados Unidos) como titular de la cuenta de desarrollador de App Store. Su empresa afiliada, MYSTONKS HOLDING LTD. (constituida conforme a las leyes de Canadá), actúa como proveedor real del servicio y es responsable del desarrollo, operación, mantenimiento, soporte al usuario y todos los servicios relacionados de la Plataforma. Al utilizar la Plataforma, usted establece una relación de servicio con MYSTONKS HOLDING LTD. Todos los ingresos (netos de las comisiones de la plataforma) pertenecen a MYSTONKS HOLDING LTD. y dicha relación se rige por las leyes y normativas fiscales de Canadá.',
            ],
        },
        {
            title: '2. Descripción del Servicio',
            content: [
                'MSX es un protocolo totalmente descentralizado y de código abierto diseñado para proporcionar servicios de negociación de activos digitales entre pares (P2P) mediante contratos inteligentes. Usted comprende y acepta que:',
                '• Naturaleza no custodial: MSX no custodia, controla ni mantiene los criptoactivos de los usuarios. Los usuarios deben gestionar sus claves privadas a través de billeteras de autocustodia;',
                '• Sin rol intermediario: Todas las transacciones se ejecutan directamente por los usuarios a través de la red blockchain. La Plataforma no participa en la coincidencia de operaciones ni en el procesamiento de fondos;',
                '• Riesgos técnicos: Aunque el código de los contratos inteligentes es de código abierto y ha sido auditado, pueden existir vulnerabilidades no descubiertas. Al utilizar este protocolo, usted asume voluntariamente los riesgos asociados.',
            ],
        },
        {
            title: '3. Elegibilidad del Usuario y Jurisdicciones Restringidas',
            content: [
                'Al acceder o utilizar la Plataforma, debe cumplir con las siguientes condiciones y proporcionar una declaración de cumplimiento:',
                '3.1 Edad legal: Usted ha alcanzado la mayoría de edad legal exigida por su jurisdicción (normalmente 18 años o más).',
                '3.2 Jurisdicciones restringidas: La Plataforma no presta servicios a residentes, ciudadanos ni entidades legales constituidas en los siguientes países o regiones:',
                '• Estados Unidos;',
                '• Canadá;',
                '• Hong Kong, China;',
                '• Regiones sancionadas: Cualquier país o región incluida en listas de sanciones mantenidas por las Naciones Unidas, la Oficina de Control de Activos Extranjeros del Departamento del Tesoro de EE. UU. (OFAC) u otras organizaciones internacionales relevantes (incluyendo, entre otros, Corea del Norte, Irán, Siria, Cuba y la región de Crimea).',
                '3.3 Obligaciones de cumplimiento: Usted declara y garantiza que no utiliza la Plataforma en nombre de ninguna persona o entidad de las regiones restringidas mencionadas y se compromete a no eludir las restricciones geográficas de la Plataforma mediante el uso de VPN, servidores proxy u otros medios técnicos.',
            ],
        },
        {
            title: '4. Responsabilidades del Usuario',
            content: [
                '4.1 Seguridad de los activos: Usted es el único responsable de mantener la confidencialidad de las claves privadas de su billetera, frases mnemotécnicas y otra información de autenticación. MSX no será responsable de ninguna pérdida de activos causada por la divulgación, pérdida o robo de claves privadas.',
                '4.2 Obligaciones de cumplimiento: Debe asegurarse de que sus actividades comerciales cumplan con las leyes y regulaciones de su país o región, incluidas, entre otras, las obligaciones fiscales y las políticas de control de capital.',
                '4.3 Actividades prohibidas: Usted no debe realizar las siguientes actividades en la Plataforma:',
                '• Interferir con el funcionamiento normal de los contratos inteligentes del protocolo;',
                '• Explotar vulnerabilidades para arbitraje, ataques o fraude;',
                '• Difundir código malicioso o cometer delitos cibernéticos.',
            ],
        },
        {
            title: '5. Exención de Responsabilidad',
            content: [
                '5.1 Prestación “tal cual”: El protocolo MSX y los servicios relacionados se proporcionan “tal cual”, sin garantías expresas o implícitas de ningún tipo (incluidas, entre otras, garantías de idoneidad, seguridad o continuidad).',
                '5.2 Limitación de responsabilidad: MSX y sus desarrolladores/colaboradores no serán responsables de pérdidas causadas por:',
                '• Vulnerabilidades de contratos inteligentes o fallos de la red blockchain;',
                '• Fluctuaciones de precios del mercado o errores en las decisiones de negociación;',
                '• Acciones regulatorias gubernamentales o cambios en las leyes y regulaciones.',
                '5.3 Riesgos de terceros: La Plataforma puede integrar servicios de terceros (por ejemplo, oráculos, puentes entre cadenas). Los riesgos asociados a dichos servicios recaen en el usuario.',
            ],
        },
        {
            title: '6. Propiedad Intelectual',
            content: [
                '6.1 El código de los contratos inteligentes, los logotipos de marca y la documentación de MSX están protegidos por leyes de derechos de autor y marcas registradas y no pueden utilizarse con fines comerciales sin autorización escrita.',
                '6.2 Los usuarios pueden acceder, bifurcar o modificar libremente el código de código abierto, siempre que cumplan con los términos de las licencias de código abierto correspondientes (por ejemplo, MIT, GPL).',
            ],
        },
        {
            title: '7. Modificación y Terminación',
            content: [
                '7.1 MSX se reserva el derecho de modificar estos Términos en cualquier momento. Los Términos actualizados se publicarán a través de anuncios de la Plataforma o del repositorio de GitHub. El uso continuado del servicio constituye la aceptación de los Términos revisados.',
                '7.2 Los usuarios pueden dejar de utilizar la Plataforma en cualquier momento; sin embargo, las transacciones ejecutadas en la cadena son irreversibles.',
            ],
        },
        {
            title: '8. Ley Aplicable y Resolución de Disputas',
            content: [
                '8.1 Estos Términos se rigen por las leyes de las Islas Vírgenes Británicas, excluyendo sus normas sobre conflicto de leyes.',
                '8.2 Cualquier disputa se resolverá prioritariamente mediante negociación amistosa; si esta fracasa, ambas partes acuerdan someter la disputa a instituciones arbitrales o tribunales de las Islas Vírgenes Británicas.',
            ],
        },
        {
            title: '9. Disposiciones Misceláneas',
            content: [
                '9.1 La invalidez de cualquier disposición de estos Términos no afectará la validez de las disposiciones restantes.',
                '9.2 Los derechos no otorgados expresamente en estos Términos quedan reservados por MSX.',
            ],
        },
    ],
    pt: [
        {
            isMainTitle: true,
            mainTitle: 'Termos de Serviço da MSX',
            updateTime: 'Última atualização: 29 de agosto de 2024',
        },
        {
            title: '1. Aceitação dos Termos e Divulgação da Entidade',
            content: [
                '1.1 Aceitação dos Termos: Ao acessar ou utilizar o Protocolo MSX (doravante denominado “Plataforma”), você reconhece que leu, compreendeu e concordou em ficar vinculado a estes Termos de Serviço (doravante denominados “Termos”).',
                '1.2 Divulgação da entidade: A Plataforma é detida e publicada nominalmente pela MSX HOLDING LLC (uma empresa constituída de acordo com as leis dos Estados Unidos) como titular da conta de desenvolvedor da App Store. Sua afiliada, MYSTONKS HOLDING LTD. (uma empresa constituída de acordo com as leis do Canadá), atua como a real prestadora de serviços, sendo responsável pelo desenvolvimento, operação, manutenção, suporte ao usuário e todos os serviços relacionados da Plataforma. Ao utilizar a Plataforma, você estabelece uma relação de serviço com a MYSTONKS HOLDING LTD. Toda a receita (líquida das comissões da plataforma) pertence à MYSTONKS HOLDING LTD., e essa relação é regida pelas leis e regulamentações fiscais do Canadá.',
            ],
        },
        {
            title: '2. Descrição do Serviço',
            content: [
                'MSX é um protocolo totalmente descentralizado e de código aberto, projetado para fornecer serviços de negociação de ativos digitais ponto a ponto (P2P) por meio de contratos inteligentes. Você compreende e concorda que:',
                '• Natureza não custodial: A MSX não custodia, controla ou mantém os criptoativos dos usuários. Os usuários devem gerenciar suas chaves privadas por meio de carteiras de autocustódia;',
                '• Ausência de intermediário: Todas as transações são executadas diretamente pelos usuários através da rede blockchain. A Plataforma não participa da correspondência de transações nem do processamento de fundos;',
                '• Riscos técnicos: Embora o código dos contratos inteligentes seja de código aberto e auditado, ainda podem existir vulnerabilidades não descobertas. Ao utilizar este protocolo, você assume voluntariamente os riscos associados.',
            ],
        },
        {
            title: '3. Elegibilidade do Usuário e Jurisdições Restritas',
            content: [
                'Ao acessar ou utilizar a Plataforma, você deve atender às seguintes condições e fornecer uma declaração de conformidade:',
                '3.1 Idade legal: Você atingiu a idade legal exigida pela sua jurisdição (normalmente 18 anos ou mais).',
                '3.2 Jurisdições restritas: A Plataforma não fornece serviços a residentes, cidadãos ou entidades legais constituídas nos seguintes países ou regiões:',
                '• Estados Unidos;',
                '• Canadá;',
                '• Hong Kong, China;',
                '• Regiões sancionadas: Qualquer país ou região listada em listas de sanções mantidas pelas Nações Unidas, pelo Escritório de Controle de Ativos Estrangeiros do Departamento do Tesouro dos EUA (OFAC) ou por outras organizações internacionais relevantes (incluindo, mas não se limitando a, Coreia do Norte, Irã, Síria, Cuba e a região da Crimeia).',
                '3.3 Obrigações de conformidade: Você declara e garante que não está utilizando a Plataforma em nome de qualquer pessoa ou entidade das regiões restritas mencionadas e se compromete a não contornar as restrições geográficas da Plataforma por meio do uso de VPNs, servidores proxy ou outros meios técnicos.',
            ],
        },
        {
            title: '4. Responsabilidades do Usuário',
            content: [
                '4.1 Segurança dos ativos: Você é o único responsável por manter a confidencialidade das chaves privadas da sua carteira, frases mnemônicas e outras informações de autenticação. A MSX não se responsabiliza por qualquer perda de ativos causada pela divulgação, perda ou roubo de chaves privadas.',
                '4.2 Obrigações de conformidade: Você deve garantir que suas atividades de negociação estejam em conformidade com as leis e regulamentos do seu país ou região, incluindo, entre outros, requisitos de declaração fiscal e políticas de controle de capital.',
                '4.3 Atividades proibidas: Você não deve se envolver nas seguintes atividades na Plataforma:',
                '• Interferir no funcionamento normal dos contratos inteligentes do protocolo;',
                '• Explorar vulnerabilidades para arbitragem, ataques ou fraude;',
                '• Disseminar código malicioso ou cometer crimes cibernéticos.',
            ],
        },
        {
            title: '5. Isenção de Responsabilidade',
            content: [
                '5.1 Prestação “no estado em que se encontra”: O protocolo MSX e os serviços relacionados são fornecidos “no estado em que se encontram”, sem quaisquer garantias expressas ou implícitas (incluindo, entre outras, garantias de adequação, segurança ou continuidade).',
                '5.2 Limitação de responsabilidade: A MSX e seus desenvolvedores/colaboradores não se responsabilizam por perdas causadas por:',
                '• Vulnerabilidades de contratos inteligentes ou falhas da rede blockchain;',
                '• Flutuações de preços de mercado ou erros de decisão de negociação;',
                '• Ações regulatórias governamentais ou alterações nas leis e regulamentos.',
                '5.3 Riscos de terceiros: A Plataforma pode integrar serviços de terceiros (por exemplo, oráculos e pontes entre cadeias). Os riscos associados a tais serviços são de responsabilidade do usuário.',
            ],
        },
        {
            title: '6. Propriedade Intelectual',
            content: [
                '6.1 O código dos contratos inteligentes, logotipos da marca e documentação da MSX são protegidos por leis de direitos autorais e marcas registradas e não podem ser utilizados para fins comerciais sem autorização por escrito.',
                '6.2 Os usuários são livres para acessar, bifurcar ou modificar o código de código aberto, desde que cumpram os termos das licenças de código aberto aplicáveis (por exemplo, MIT, GPL).',
            ],
        },
        {
            title: '7. Modificação e Rescisão',
            content: [
                '7.1 A MSX reserva-se o direito de modificar estes Termos a qualquer momento. Os Termos atualizados serão publicados por meio de anúncios da Plataforma ou do repositório GitHub. O uso contínuo dos serviços constitui aceitação dos Termos revisados.',
                '7.2 Os usuários podem deixar de utilizar a Plataforma a qualquer momento; no entanto, as transações executadas na blockchain são irreversíveis.',
            ],
        },
        {
            title: '8. Lei Aplicável e Resolução de Conflitos',
            content: [
                '8.1 Estes Termos são regidos pelas leis das Ilhas Virgens Britânicas, excluindo suas normas de conflito de leis.',
                '8.2 Quaisquer disputas deverão ser resolvidas prioritariamente por meio de negociação amigável; caso a negociação falhe, ambas as partes concordam em submeter a disputa a instituições arbitrais ou tribunais das Ilhas Virgens Britânicas.',
            ],
        },
        {
            title: '9. Disposições Gerais',
            content: [
                '9.1 A invalidade de qualquer cláusula destes Termos não afeta a validade das demais cláusulas.',
                '9.2 Os direitos não expressamente concedidos nestes Termos são reservados pela MSX.',
            ],
        },
    ],
}
const TermService = ({ confirmSendModule, confirmSendModuleClose }) => {
    const { t, i18n } = useTranslation()
    const data = content[i18n.language || 'en']

    return (
        <Actionsheet isOpen={confirmSendModule} snapPoints={[90]} onClose={confirmSendModuleClose}>
            <ActionsheetBackdrop className="bg-[#444]" />
            <ActionsheetContent className="bg-[--bg-color] flex-1 border-0">
                <ActionsheetDragIndicatorWrapper>
                    <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                </ActionsheetDragIndicatorWrapper>
                <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{
                        paddingBottom: 120, // 防止最后一行被遮
                        flexGrow: 1,
                    }}
                    showsVerticalScrollIndicator
                >
                    {data.map((section, index) => (
                        <View key={index}>
                            {section.isMainTitle ? (
                                <View>
                                    <Text className="text-[28px] font-bold text-[--color-text]">
                                        {section.mainTitle}
                                    </Text>
                                    <Text className="text-[--color-text-subtle]">
                                        {section.updateTime}
                                    </Text>
                                </View>
                            ) : (
                                <View>
                                    <Text className="mb-[12px] mt-[20px] text-[16px] font-bold text-[--color-text]">
                                        {section.title}
                                    </Text>
                                    {section.content.map((text, idx) => (
                                        <Text
                                            key={idx}
                                            className={`text-[--color-text-weak] ${
                                                text.includes('•') ? '' : 'mb-[20px]'
                                            }`}
                                        >
                                            {text}
                                        </Text>
                                    ))}
                                </View>
                            )}
                        </View>
                    ))}
                </ScrollView>
            </ActionsheetContent>
        </Actionsheet>
    )
}

export default TermService
