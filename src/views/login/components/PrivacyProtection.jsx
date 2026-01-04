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
            mainTitle: 'MSX 隐私保护协议',
            updateTime: '最近更新时间 2024年8月29日',
            subTitle:
                'MSX 是一个完全去中心化的数字货币交易协议（以下简称“本协议”）。我们致力于保护用户隐私，并明确说明数据的处理方式。基于去中心化特性，本协议与传统中心化平台存在显著差异，请仔细阅读以下内容。',
        },
        {
            title: '1. 接受条款与主体说明',
            content: [
                '1.1 协议达成： 通过访问或使用 MSX 协议（以下简称“本平台”），您确认已阅读、理解并同意受本隐私协议及其关联的服务条款约束。 ',
                '1.2 主体声明： 本平台由 MSX HOLDING LLC.（一家根据美国法律设立的公司）作为 App Store 开发者账户持有者和名义发布主体；其关联方 MYSTONKS HOLDING LTD.（一家根据加拿大法律设立的公司）作为实际服务提供者，负责本平台的开发、运营、维护、用户支持及所有相关服务。用户与 MYSTONKS HOLDING LTD. 建立服务关系，所有服务相关的交互及数据处理均由该实体负责，并适用加拿大法律及相关税务规定。',
            ],
        },
        {
            title: '2. 用户资格与受限司法管辖区',
            content: [
                '鉴于不同司法管辖区对隐私保护及去中心化协议的监管要求存在差异，本平台实施以下访问限制：',
                '2.1 法定年龄： 您必须已达到所在地法律规定的法定成年年龄（通常为 18 周岁以上）。',
                '2.2 禁入区域声明： 本平台明确不对以下国家或地区的居民、公民或在该地设立的法律实体提供服务：',
                '美国 (United States)；',
                '加拿大 (Canada)；',
                '中国香港 (Hong Kong, China)；',
                '受制裁地区： 任何被联合国、美国财政部海外资产控制办公室（OFAC）、或相关国际组织列入制裁名单的国家或地区。',
                '2.3 合规义务： 您承诺不是代表上述受限地区的人员使用本平台，且不使用 VPN 等手段规避地理限制。',
            ],
        },
        {
            title: '3. 数据收集范围',
            content: [
                '3.1 不收集的信息',
                'MSX 不会收集或存储以下任何用户信息：',
                '• 身份信息（如姓名、地址、身份证号、护照等）；',
                '• 联系方式（如电子邮件、电话号码）；',
                '• IP地址、设备标识符或浏览器指纹；',
                '• 交易记录或钱包余额（所有交易由用户通过区块链网络直接完成）。',
                '3.2 链上公开数据',
                '区块链网络的固有特性导致以下数据默认公开且不可篡改：',
                '• 用户钱包地址及其链上交易哈希；',
                '• 通过智能合约执行的交易详情（如代币类型、数量、时间戳）；',
                '• 用户与 MSX 协议交互的链上操作记录。',
                '请注意：上述数据可被第三方区块链浏览器公开查询。',
            ],
        },
        {
            title: '4. 数据使用与共享',
            content: [
                '4.1 数据使用目的',
                'MSX 仅通过前端界面或开源代码与用户交互，数据的处理完全由用户自主完成。我们可能通过匿名化数据分析：',
                '• 优化协议性能与用户体验；',
                '• 监控智能合约安全性；',
                '• 生成全局统计信息（如总交易量、流动性池规模）。',
                '4.2 数据共享原则',
                '• 无第三方共享：MSX 不会向任何第三方出售、出租或共享用户数据；',
                '• 执法配合：若收到合法司法管辖机构的正式要求，我们可能在技术可行范围内协助解析链上公开数据。',
            ],
        },
        {
            title: '5. 用户权利与选择',
            content: [
                '5.1 匿名性保护',
                '用户可通过以下方式增强隐私：',
                '• 使用匿名钱包地址（如新生成的地址）；',
                '• 借助隐私工具（如 VPN、Tor 浏览器）访问协议前端；',
                '• 避免在链上交易中关联个人身份信息。',
                '5.2 数据控制权',
                '由于 MSX 不存储用户数据，您无需也无法通过本协议行使以下权利：',
                '• 数据访问、更正或删除请求；',
                '• 数据可携带权；',
                '• 限制或反对数据处理。',
            ],
        },
        {
            title: '6. 数据安全措施',
            content: [
                '6.1 技术防护',
                '• 智能合约代码开源并经过第三方安全审计；',
                '• 前端界面部署 HTTPS 加密通信；',
                '• 定期更新依赖库以修复潜在漏洞。',
                '6.2 用户自主责任',
                '• 妥善保管私钥与助记词，避免通过社交工程或钓鱼攻击泄露；',
                '• 警惕伪装成 MSX 的恶意网站或应用程序。',
            ],
        },
        {
            title: '7. 用户责任',
            content: [
                '7.1 资产安全：您需自行负责钱包私钥、助记词及其他身份验证信息的保密，MSX 对因私钥泄露、丢失或被盗导致的资产损失不承担责任。',
                '7.2 合规义务：您需确保交易行为符合所在国家/地区的法律法规，包括但不限于申报税务、遵守资本管制政策等。',
                '7.3 禁止行为：您不得通过本平台从事以下活动：',
                '• 干扰协议智能合约的正常运行；',
                '• 利用漏洞进行套利、攻击或欺诈；',
                '• 传播恶意代码或实施网络犯罪。',
            ],
        },
        {
            title: '8. 免责声明',
            content: [
                '基于去中心化特性，MSX 无法：',
                '• 删除或修改已上链的交易数据；',
                '• 阻止第三方通过公开数据推断用户行为；',
                '• 控制用户通过集成服务（如钱包、跨链桥）泄露的个人信息。',
            ],
        },
        {
            title: '9. 儿童隐私保护',
            content: [
                'MSX 不面向未满法定成年年龄（通常为18周岁）的用户提供服务。若发现未成年人使用本协议，请联系我们以移除相关链上数据（技术上可能不可行）。',
            ],
        },
        {
            title: '10. 国际数据传输',
            content: [
                '区块链网络的全球性意味着链上数据可能存储于任何司法管辖区的节点中。MSX 不控制数据的物理存储位置。',
            ],
        },
        {
            title: '11. 协议更新',
            content: [
                '我们可能修订本隐私协议以反映技术或法律变化，更新内容将通过以下方式通知：',
                '• 在网站发布；',
                '• 更新 GitHub 仓库的协议文档。',
                '继续使用本协议即视为接受修订条款。',
            ],
        },
        {
            title: '12. 其他',
            content: [
                '• 本协议不构成法律建议，用户应自行评估隐私风险；',
                '• 建议咨询专业律师以确保符合适用司法管辖区的隐私法规（如 GDPR、CCPA 等）。',
            ],
        },
    ],
    zh_TW: [
        {
            isMainTitle: true,
            mainTitle: 'MSX 隱私保護協議',
            updateTime: '最後更新於 2024 年 8 月 29 日',
            subTitle:
                'MSX 是一個完全去中心化的數位貨幣交易協議（以下簡稱「本協議」）。我們致力於保護使用者隱私並明確說明數據處理方式。由於去中心化的性質，本協議與傳統的中心化平台有顯著不同。請仔細閱讀以下內容。',
        },
        {
            title: '1. 條款接受與實體披露',
            content: [
                '1.1 條款接受：透過訪問或使用 MSX 協議（以下簡稱「本平台」），即表示您確認已閱讀、理解並同意受本隱私政策及其相關服務條款的約束。',
                '1.2 實體披露：本平台由 MSX HOLDING LLC（一家根據美國法律成立的公司）持有並以 App Store 開發者帳號持有者的身份名義發布。其關聯公司 MYSTONKS HOLDING LTD.（一家根據加拿大法律成立的公司）作為實際服務提供商，負責本平台的開發、運營、維護、用戶支持及所有相關服務。透過使用本平台，您與 MYSTONKS HOLDING LTD. 建立了服務關係，該公司將全權負責所有與服務相關的交互和數據處理。此關係受加拿大法律和相關稅務條例的管轄。',
            ],
        },
        {
            title: '2. 用戶資格與受限司法管轄區',
            content: [
                '鑑於不同司法管轄區對隱私保護和去中心化協議的監管要求不同，本平台實施以下訪問限制：',
                '2.1 法定年齡：您必須達到您所屬司法管轄區要求的法定成年年齡（通常為 18 歲或以上）。',
                '2.2 受限司法管轄區：本平台明確不向以下國家或地區的居民、公民或在該地註冊的法人實體提供服務：',
                '• 美國；',
                '• 加拿大；',
                '• 中國香港；',
                '制裁地區：聯合國、美國財政部外國資產控制辦公室 (OFAC) 或其他相關國際組織維護的制裁名單上的任何國家或地區。',
                '2.3 合規義務：您聲明並保證您並非代表上述受限地區的任何個人或實體使用本平台，並承諾不透過使用 VPN 或其他技術手段規避地理限制。',
            ],
        },
        {
            title: '3. 數據收集範圍',
            content: [
                '3.1 不收集的信息',
                'MSX 不收集或存儲以下任何用戶信息：',
                '• 身份信息（如姓名、地址、身份證號、護照）；',
                '• 聯繫信息（如電子郵件、電話號碼）；',
                '• IP 地址、設備識別符或瀏覽器指紋；',
                '• 交易記錄或錢包餘額（所有交易均由用戶透過區塊鏈網絡直接完成）。',
                '3.2 鏈上公共數據',
                '區塊鏈網絡的固有性質意味著以下數據在默認情況下是公開且不可篡改的：',
                '• 用戶錢包地址及其鏈上交易哈希；',
                '• 透過智能合約執行的交易詳情（如代幣類型、金額、時間戳）；',
                '• 用戶與 MSX 協議交互的鏈上操作記錄。',
                '註：上述數據可由第三方區塊鏈瀏覽器公開查詢。',
            ],
        },
        {
            title: '4. 數據使用與共享',
            content: [
                '4.1 數據使用目的',
                'MSX 僅透過前端界面或開源代碼與用戶交互，數據處理完全由用戶驅動。我們可能會分析匿名數據以：',
                '• 優化協議性能和用戶體驗；',
                '• 監控智能合約安全；',
                '• 生成全局統計數據（如總交易量、流動性池規模）。',
                '4.2 數據共享原則',
                '• 無第三方共享：MSX 不會向任何第三方出售、出租或共享用戶數據；',
                '• 執法配合：如果法律認可的司法機關提出正式請求，我們可能會在技術可行範圍內協助解析鏈上公共數據。',
            ],
        },
        {
            title: '5. 用戶權利與選擇',
            content: [
                '5.1 匿名保護',
                '用戶可以透過以下方法增強隱私：',
                '• 使用匿名錢包地址（如新生成的地址）；',
                '• 使用隱私工具（如 VPN、Tor 瀏覽器）訪問協議前端；',
                '• 避免將個人身份信息與鏈上交易關聯。',
                '5.2 數據控制權',
                '由於 MSX 不存儲用戶數據，您無法透過本協議行使以下權利：',
                '• 數據訪問、更正或刪除請求；',
                '• 數據可攜帶性；',
                '• 限制或反對數據處理。',
            ],
        },
        {
            title: '6. 數據安全措施',
            content: [
                '6.1 技術保障',
                '• 智能合約代碼已開源並經過第三方安全審計；',
                '• 前端界面部署 HTTPS 加密通訊；',
                '• 定期更新依賴庫以修復潛在漏洞。',
                '6.2 用戶責任',
                '• 妥善保管私鑰和助記詞，防止透過社會工程學或網路釣魚攻擊洩露；',
                '• 警惕冒充 MSX 的惡意網站或應用程式。',
            ],
        },
        {
            title: '7. 用戶責任',
            content: [
                '7.1 資產安全：您全權負責保持您的錢包私鑰、助記詞和其他身分驗證資訊的機密性。MSX 對因私鑰洩漏、丟失或被盜而導致的資產損失不承擔任何責任。',
                '7.2 合規義務：您必須確保您的交易活動符合您所在國家/地區的法律法規，包括但不限於稅務報告和資本管制政策。',
                '7.3 禁止行為：您不得在本平台上從事以下活動：',
                '• 干擾協議智能合約的正常運行；',
                '• 利用漏洞進行套利、攻擊或欺詐；',
                '• 傳播惡意代碼或實施網絡犯罪。',
            ],
        },
        {
            title: '8. 免責聲明',
            content: [
                '由於 MSX 的去中心化性質，無法保證以下事項：',
                '• 刪除或修改鏈上交易數據；',
                '• 防止第三方透過公開數據推斷用戶行為；',
                '• 對透過集成服務（如錢包、跨鏈橋）洩露的個人信息進行控制。',
            ],
        },
        {
            title: '9. 未成年人隱私保護',
            content: [
                'MSX 不向未達法定成年年齡（通常為 18 歲）的用戶提供服務。如果發現未成年人使用本協議，請聯繫我們以移除相關的鏈上數據（技術上可能無法實現）。',
            ],
        },
        {
            title: '10. 國際數據傳輸',
            content: [
                '區塊鏈網絡的全球性質意味著鏈上數據可能存儲在任何司法管轄區的節點上。MSX 不控制數據的物理存儲位置。',
            ],
        },
        {
            title: '11. 協議更新',
            content: [
                '我們可能會修訂本隱私協議以反映技術或法律變化。更新將透過以下方式通知：',
                '• 在網站上發布；',
                '• 更新 GitHub 倉庫中的協議文檔。',
                '繼續使用本協議即表示接受修訂後的條款。',
            ],
        },
        {
            title: '12. 其他',
            content: [
                '• 本協議不構成法律建議，用戶應獨立評估隱私風險；',
                '• 建議諮詢專業律師以確保符合適用的隱私法規（如 GDPR、CCPA）。',
            ],
        },
    ],
    en: [
        {
            isMainTitle: true,
            mainTitle: 'MSX Privacy Protection Agreement',
            updateTime: 'Last updated on August 29, 2024',
            subTitle:
                "MSX is a fully decentralized digital currency trading protocol (hereinafter referred to as 'this agreement'). We are committed to protecting user privacy and clearly stating how data is processed. Due to the decentralized nature, this agreement significantly differs from traditional centralized platforms. Please carefully read the following content.",
        },
        {
            title: '1. Acceptance of Terms and Entity Disclosure',
            content: [
                '1.1 Acceptance of Terms: By accessing or using the MSX Protocol (hereinafter referred to as "the Platform"), you acknowledge that you have read, understood, and agreed to be bound by this Privacy Policy and its associated Terms of Service.',
                '1.2 Entity Disclosure: The Platform is held and nominally published by MSX HOLDING LLC. (a company incorporated under the laws of the United States) as the App Store developer account holder. Its affiliate, MYSTONKS HOLDING LTD. (a company incorporated under the laws of Canada), acts as the actual service provider, responsible for the development, operation, maintenance, user support, and all related services of the Platform. By using the Platform, you establish a service relationship with MYSTONKS HOLDING LTD., which shall be solely responsible for all service-related interactions and data processing. This relationship is governed by Canadian laws and relevant tax regulations.',
            ],
        },
        {
            title: '2. User Eligibility and Restricted Jurisdictions',
            content: [
                'In view of the varying regulatory requirements for privacy protection and decentralized protocols across different jurisdictions, the Platform implements the following access restrictions:',
                '2.1 Legal Age: You must have reached the legal age of majority required by your jurisdiction (typically 18 years of age or older).',
                '2.2 Restricted Jurisdictions: The Platform explicitly does not provide services to residents, citizens, or legal entities incorporated in the following countries or regions:',
                '• The United States;',
                '• Canada;',
                '• Hong Kong, China;',
                'Sanctioned Regions: Any country or region listed on sanctions lists maintained by the United Nations, the U.S. Department of the Treasury’s Office of Foreign Assets Control (OFAC), or other relevant international organizations.',
                '2.3 Compliance Obligations: You represent and warrant that you are not using the Platform on behalf of any person or entity from the aforementioned restricted regions, and you commit not to circumvent geographical restrictions through the use of VPNs or other technical means.',
            ],
        },
        {
            title: '3. Scope of Data Collection',
            content: [
                '3.1 Information Not Collected',
                'MSX does not collect or store any of the following user information:',
                '• Identity information (e.g., name, address, ID number, passport);',
                '• Contact information (e.g., email, phone number);',
                '• IP address, device identifiers, or browser fingerprints;',
                '• Transaction records or wallet balances (all transactions are completed directly by users through the blockchain network).',
                '3.2 On-Chain Public Data',
                'The inherent nature of blockchain networks means the following data is public and immutable by default:',
                '• User wallet addresses and their on-chain transaction hashes;',
                '• Transaction details executed through smart contracts (e.g., token type, amount, timestamp);',
                '• On-chain operation records of user interactions with the MSX protocol.',
                'Note: The above data can be publicly queried by third-party blockchain explorers.',
            ],
        },
        {
            title: '4. Data Usage and Sharing',
            content: [
                '4.1 Purpose of Data Usage',
                'MSX interacts with users solely through front-end interfaces or open-source code, and data processing is entirely user-driven. We may analyze anonymized data to:',
                '• Optimize protocol performance and user experience;',
                '• Monitor smart contract security;',
                '• Generate global statistics (e.g., total transaction volume, liquidity pool size).',
                '4.2 Data Sharing Principles',
                '• No third-party sharing: MSX will not sell, rent, or share user data with any third party;',
                '• Law enforcement cooperation: If formally requested by a legally recognized judicial authority, we may assist in parsing on-chain public data within technically feasible limits.',
            ],
        },
        {
            title: '5. User Rights and Choices',
            content: [
                '5.1 Anonymity Protection',
                'Users can enhance privacy through the following methods:',
                '• Use anonymous wallet addresses (e.g., newly generated addresses);',
                '• Access the protocol front-end using privacy tools (e.g., VPN, Tor browser);',
                '• Avoid associating personal identity information with on-chain transactions.',
                '5.2 Data Control Rights',
                'Since MSX does not store user data, you cannot exercise the following rights through this protocol:',
                '• Data access, correction, or deletion requests;',
                '• Data portability;',
                '• Restriction or objection to data processing.',
            ],
        },
        {
            title: '6. Data Security Measures',
            content: [
                '6.1 Technical Safeguards',
                '• Smart contract code is open-source and has undergone third-party security audits;',
                '• Front-end interfaces deploy HTTPS encrypted communication;',
                '• Regular updates to dependency libraries to fix potential vulnerabilities.',
                '6.2 User Responsibilities',
                '• Safeguard private keys and mnemonic phrases to prevent leaks through social engineering or phishing attacks;',
                '• Be vigilant against malicious websites or applications impersonating MSX.',
            ],
        },
        {
            title: '7. User Responsibilities',
            content: [
                '7.1 Asset Security: You are solely responsible for keeping your wallet private keys, mnemonic phrases, and other authentication information confidential. MSX is not liable for asset losses caused by the leakage, loss, or theft of private keys.',
                '7.2 Compliance Obligations: You must ensure that your trading activities comply with the laws and regulations of your country/region, including but not limited to tax reporting and capital control policies.',
                '7.3 Prohibited Activities: You must not engage in the following activities on this platform:',
                "• Disrupting the normal operation of the protocol's smart contracts;",
                '• Exploiting vulnerabilities for arbitrage, attacks, or fraud;',
                '• Spreading malicious code or committing cybercrimes.',
            ],
        },
        {
            title: '8. Disclaimer',
            content: [
                'Due to the decentralized nature of MSX, the following cannot be guaranteed:',
                '• Deletion or modification of on-chain transaction data;',
                '• Prevention of third-party inference of user behavior through public data;',
                '• Control over personal information leaked through integrated services (e.g., wallets, cross-chain bridges).',
            ],
        },
        {
            title: "9. Children's Privacy Protection",
            content: [
                'MSX does not provide services to users under the legal age of majority (typically 18 years old). If a minor is found using this protocol, please contact us to remove the relevant on-chain data (technically may not be feasible).',
            ],
        },
        {
            title: '10. International Data Transfers',
            content: [
                'The global nature of blockchain networks means on-chain data may be stored on nodes in any jurisdiction. MSX does not control the physical storage location of data.',
            ],
        },
        {
            title: '11. Agreement Updates',
            content: [
                'We may revise this privacy agreement to reflect technical or legal changes. Updates will be notified through the following methods:',
                '• Publishing on the website;',
                '• Updating the agreement documentation in the GitHub repository.',
                'Continued use of this protocol constitutes acceptance of the revised terms.',
            ],
        },
        {
            title: '12. Miscellaneous',
            content: [
                '• This agreement does not constitute legal advice, and users should assess privacy risks independently;',
                '• It is recommended to consult a professional lawyer to ensure compliance with applicable privacy regulations (e.g., GDPR, CCPA).',
            ],
        },
    ],
    ja: [
        {
            isMainTitle: true,
            mainTitle: 'MSX プライバシー保護合意書',
            updateTime: '最終更新日：2024年8月29日',
            subTitle:
                'MSXは完全に分散化されたデジタル通貨取引プロトコル（以下、「本合意」といいます）です。当社はユーザーのプライバシー保護に努め、データがどのように処理されるかを明確に規定します。分散型の性質上、本合意は従来の集中型プラットフォームとは大きく異なります。以下の内容を注意深くお読みください。',
        },
        {
            title: '1. 規約への同意と主体の開示',
            content: [
                '1.1 規約への同意：MSXプロトコル（以下、「本プラットフォーム」といいます）にアクセスまたは使用することにより、利用者は本プライバシーポリシーおよび関連する利用規約を読み、理解し、拘束されることに同意したものとみなされます。',
                '1.2 主体の開示：本プラットフォームは、App Storeのデベロッパーアカウント保持者として、MSX HOLDING LLC.（米国法に基づいて設立された会社）によって保有および名目上公開されています。その関連会社であるMYSTONKS HOLDING LTD.（カナダ法に基づいて設立された会社）が実際のサービスプロバイダーとして、本プラットフォームの開発、運営、メンテナンス、ユーザーサポート、およびすべての関連サービスを担当します。本プラットフォームを使用することにより、利用者はMYSTONKS HOLDING LTD.との間にサービス関係を確立し、同社がすべてのサービス関連のやり取りおよびデータ処理に対して単独で責任を負うものとします。この関係はカナダの法律および関連する税務規制に準拠します。',
            ],
        },
        {
            title: '2. ユーザー資格および制限地域',
            content: [
                '管轄区域によってプライバシー保護および分散型プロトコルに関する規制要件が異なるため、本プラットフォームは以下のアクセス制限を実施します。',
                '2.1 法定年齢：利用者は、居住する管轄区域で定められた法定成人年齢（通常は18歳以上）に達している必要があります。',
                '2.2 制限地域：本プラットフォームは、以下の国または地域の居住者、市民、または設立された法人に対して明示的にサービスを提供しません。',
                '• 米国',
                '• カナダ',
                '• 中国香港',
                '制裁地域：国連、米国財務省外国資産管理局（OFAC）、またはその他の関連する国際機関が管理する制裁リストに記載されている国または地域。',
                '2.3 遵守義務：利用者は、上記の制限地域の個人または団体を代理して本プラットフォームを使用していないことを表明および保証し、VPNやその他の技術的手段を通じて地理的制限を回避しないことを約束します。',
            ],
        },
        {
            title: '3. データ収集の範囲',
            content: [
                '3.1 収集しない情報',
                'MSXは以下のユーザー情報を収集または保存しません。',
                '• 識別情報（例：名前、住所、身分証明書番号、パスポート）',
                '• 連絡先情報（例：メールアドレス、電話番号）',
                '• IPアドレス、デバイス識別子、またはブラウザのフィンガープリント',
                '• 取引記録またはウォレット残高（すべての取引は、ユーザーによってブロックチェーンネットワークを通じて直接完了されます）',
                '3.2 オンチェーンの公開データ',
                'ブロックチェーンネットワークの本来の性質上、以下のデータはデフォルトで公開され、不変です。',
                '• ユーザーのウォレットアドレスおよびそのオンチェーン取引ハッシュ',
                '• スマートコントラクトを通じて実行された取引の詳細（例：トークンの種類、金額、タイムスタンプ）',
                '• 利用者によるMSXプロトコルとの相互作用のオンチェーン操作記録',
                '注：上記のデータは、第三者のブロックチェーンエクスプローラーを通じて公開クエリが可能です。',
            ],
        },
        {
            title: '4. データの使用と共有',
            content: [
                '4.1 データ使用の目的',
                'MSXはフロントエンドインターフェースまたはオープンソースコードを通じてのみユーザーと対話しており、データ処理は完全にユーザー主導です。当社は以下の目的で匿名化されたデータを分析することがあります。',
                '• プロトコルのパフォーマンスとユーザーエクスペリエンスの最適化',
                '• スマートコントラクトのセキュリティ監視',
                '• グローバルな統計の生成（例：総取引量、流動性プールの規模）',
                '4.2 データ共有の原則',
                '• 第三者との共有なし：MSXはユーザーデータを第三者に販売、賃貸、または共有しません。',
                '• 法執行機関への協力：法的に認められた司法当局から正式な要請があった場合、技術的に可能な範囲でオンチェーン公開データの解析を支援することがあります。',
            ],
        },
        {
            title: '5. ユーザーの権利と選択肢',
            content: [
                '5.1 匿名性の保護',
                '利用者は以下の方法を通じてプライバシーを強化できます。',
                '• 匿名ウォレットアドレス（例：新規に生成されたアドレス）の使用',
                '• プライバシーツール（例：VPN、Torブラウザ）を使用したプロトコルフロントエンドへのアクセス',
                '• 個人の識別情報とオンチェーン取引との関連付けの回避',
                '5.2 データ制御権',
                'MSXはユーザーデータを保存しないため、本プロトコルを通じて以下の権利を行使することはできません。',
                '• データのアクセス、訂正、または削除の要求',
                '• データポータビリティ',
                '• データ処理への制限または異議申し立て',
            ],
        },
        {
            title: '6. データセキュリティ対策',
            content: [
                '6.1 技術的保護',
                '• スマートコントラクトのコードはオープンソースであり、第三者によるセキュリティ監査を受けています。',
                '• フロントエンドインターフェースはHTTPS暗号化通信を導入しています。',
                '• 潜在的な脆弱性を修正するため、依存ライブラリの定期的なアップデートを行っています。',
                '6.2 ユーザーの責任',
                '• ソーシャルエンジニアリングやフィッシング攻撃による漏洩を防ぐため、秘密鍵やニーモニックフレーズを安全に管理してください。',
                '• MSXになりすました悪質なウェブサイトやアプリケーションに警戒してください。',
            ],
        },
        {
            title: '7. ユーザーの責任',
            content: [
                '7.1 資産の安全：利用者は、ウォレットの秘密鍵、ニーモニックフレーズ、およびその他の認証情報の機密性を維持することに対して単独で責任を負います。MSXは、秘密鍵の漏洩、紛失、または盗難によって生じた資産の損失について責任を負いません。',
                '7.2 遵守義務：利用者は、税務報告や資本規制ポリシーを含むがこれらに限定されない、居住する国/地域の法律および規制に取引活動が準拠していることを確認する必要があります。',
                '7.3 禁止行為：利用者は本プラットフォームで以下の行為を行ってはなりません。',
                '• プロトコルのスマートコントラクトの正常な動作を妨害すること',
                '• 脆弱性を利用した裁定取引、攻撃、または詐欺',
                '• 悪質なコードの拡散やサイバー犯罪の実行',
            ],
        },
        {
            title: '8. 免責事項',
            content: [
                'MSXの分散型の性質上、以下の事項は保証されません。',
                '• オンチェーン取引データの削除または修正',
                '• 公開データを通じた第三者によるユーザー行動の推測の防止',
                '• 統合されたサービス（例：ウォレット、クロスチェーンブリッジ）を通じて漏洩した個人情報の制御',
            ],
        },
        {
            title: '9. 子供のプライバシー保護',
            content: [
                'MSXは、法定成人年齢（通常は18歳）未満のユーザーにサービスを提供しません。未成年者が本プロトコルを使用していることが判明した場合は、関連するオンチェーンデータの削除について当社にご連絡ください（技術的に不可能な場合があります）。',
            ],
        },
        {
            title: '10. 国際的なデータ転送',
            content: [
                'ブロックチェーンネットワークのグローバルな性質上、オンチェーンデータはあらゆる管轄区域のノードに保存される可能性があります。MSXはデータの物理的な保存場所を管理しません。',
            ],
        },
        {
            title: '11. 合意書の更新',
            content: [
                '技術的または法的な変更を反映するために、本プライバシー合意書を改訂することがあります。更新は以下の方法で通知されます。',
                '• ウェブサイト上での公開',
                '• GitHubリポジトリ内の合意書ドキュメントの更新',
                '本プロトコルの継続的な使用は、改訂された規約への同意を構成します。',
            ],
        },
        {
            title: '12. その他',
            content: [
                '• 本合意は法的助言を構成するものではなく、利用者はプライバシーリスクを独立して評価する必要があります。',
                '• 適用されるプライバシー規制（例：GDPR、CCPA）への準拠を確実にするために、専門の弁護士に相談することをお勧めします。',
            ],
        },
    ],
    ko: [
        {
            isMainTitle: true,
            mainTitle: 'MSX 개인정보 보호 협정',
            updateTime: '최종 업데이트: 2024년 8월 29일',
            subTitle:
                "MSX는 완전한 탈중앙화 디지털 통화 거래 프로토콜(이하 '본 협정')입니다. 당사는 사용자 개인정보를 보호하고 데이터 처리 방식을 명확히 밝히기 위해 최선을 다하고 있습니다. 탈중앙화 특성상 본 협정은 기존의 중앙 집중식 플랫폼과 크게 다릅니다. 다음 내용을 주의 깊게 읽어주시기 바랍니다.",
        },
        {
            title: '1. 약관 동의 및 주체 공개',
            content: [
                '1.1 약관 동의: MSX 프로토콜(이하 "플랫폼")에 접속하거나 이를 이용함으로써 귀하는 본 개인정보 처리방침 및 관련 서비스 약관을 읽고 이해했으며 이에 구속되는 데 동의함을 인정합니다.',
                '1.2 주체 공개: 플랫폼은 App Store 개발자 계정 보유자로서 MSX HOLDING LLC.(미국 법률에 따라 설립된 회사)가 보유하고 명목상 게시합니다. 그 계열사인 MYSTONKS HOLDING LTD.(캐나다 법률에 따라 설립된 회사)가 실제 서비스 제공자로서 플랫폼의 개발, 운영, 유지보수, 사용자 지원 및 모든 관련 서비스를 담당합니다. 플랫폼을 사용함으로써 귀하는 MYSTONKS HOLDING LTD.와 서비스 관계를 형성하게 되며, 해당 회사가 모든 서비스 관련 상호작용 및 데이터 처리에 대해 전적인 책임을 집니다. 이 관계는 캐나다 법률 및 관련 세무 규정의 관할을 받습니다.',
            ],
        },
        {
            title: '2. 사용자 자격 및 제한 관할 구역',
            content: [
                '관할 구역마다 개인정보 보호 및 탈중앙화 프로토콜에 대한 규제 요구 사항이 다르므로 플랫폼은 다음과 같은 접속 제한을 시행합니다.',
                '2.1 법정 연령: 귀하는 해당 관할 구역에서 요구하는 법정 성년 연령(일반적으로 만 18세 이상)에 도달해야 합니다.',
                '2.2 제한 관할 구역: 플랫폼은 다음 국가 또는 지역의 거주자, 시민 또는 법인에 서비스를 제공하지 않음을 명시합니다.',
                '• 미국',
                '• 캐나다',
                '• 중국 홍콩',
                '제재 지역: 유엔, 미국 재무부 해외자산통제국(OFAC) 또는 기타 관련 국제기구에서 유지하는 제재 목록에 포함된 모든 국가 또는 지역.',
                '2.3 준수 의무: 귀하는 상기 제한 지역의 개인 또는 단체를 대신하여 플랫폼을 사용하지 않음을 진술하고 보증하며, VPN 또는 기타 기술적 수단을 통해 지리적 제한을 우회하지 않을 것을 약속합니다.',
            ],
        },
        {
            title: '3. 데이터 수집 범위',
            content: [
                '3.1 수집하지 않는 정보',
                'MSX는 다음과 같은 사용자 정보를 수집하거나 저장하지 않습니다.',
                '• 신원 정보(예: 이름, 주소, 주민등록번호, 여권)',
                '• 연락처 정보(예: 이메일, 전화번호)',
                '• IP 주소, 기기 식별자 또는 브라우저 지문',
                '• 거래 기록 또는 지갑 잔액(모든 거래는 블록체인 네트워크를 통해 사용자가 직접 완료함)',
                '3.2 온체인 공개 데이터',
                '블록체인 네트워크의 본질적인 특성으로 인해 다음 데이터는 기본적으로 공개되며 변경할 수 없습니다.',
                '• 사용자 지갑 주소 및 온체인 거래 해시',
                '• 스마트 계약을 통해 실행된 거래 세부 정보(예: 토큰 유형, 수량, 타임스탬프)',
                '• 사용자와 MSX 프로토콜 간의 상호작용에 대한 온체인 운영 기록',
                '참고: 위의 데이터는 제3자 블록체인 탐색기를 통해 공개적으로 조회할 수 있습니다.',
            ],
        },
        {
            title: '4. 데이터 사용 및 공유',
            content: [
                '4.1 데이터 사용 목적',
                'MSX는 프런트엔드 인터페이스 또는 오픈 소스 코드를 통해서만 사용자와 상호작용하며, 데이터 처리는 전적으로 사용자에 의해 주도됩니다. 당사는 다음과 같은 목적으로 익명화된 데이터를 분석할 수 있습니다.',
                '• 프로토콜 성능 및 사용자 경험 최적화',
                '• 스마트 계약 보안 모니터링',
                '• 글로벌 통계 생성(예: 총 거래량, 유동성 풀 규모)',
                '4.2 데이터 공유 원칙',
                '• 제3자 공유 금지: MSX는 사용자 데이터를 제3자에게 판매, 대여 또는 공유하지 않습니다.',
                '• 법 집행 협조: 법적으로 인정된 사법 기관의 공식적인 요청이 있는 경우, 기술적으로 가능한 범위 내에서 온체인 공개 데이터 분석을 지원할 수 있습니다.',
            ],
        },
        {
            title: '5. 사용자의 권리 및 선택',
            content: [
                '5.1 익명성 보호',
                '사용자는 다음과 같은 방법을 통해 프라이버시를 강화할 수 있습니다.',
                '• 익명 지갑 주소 사용(예: 새로 생성된 주소)',
                '• 프라이버시 도구(예: VPN, Tor 브라우저)를 사용하여 프로토콜 프런트엔드 접속',
                '• 개인 신원 정보와 온체인 거래의 결합 방지',
                '5.2 데이터 제어권',
                'MSX는 사용자 데이터를 저장하지 않으므로 귀하는 이 프로토콜을 통해 다음과 같은 권리를 행사할 수 없습니다.',
                '• 데이터 접속, 수정 또는 삭제 요청',
                '• 데이터 이동성',
                '• 데이터 처리 제한 또는 반대',
            ],
        },
        {
            title: '6. 데이터 보안 조치',
            content: [
                '6.1 기술적 보호 조치',
                '• 스마트 계약 코드는 오픈 소스이며 제3자 보안 감사를 받았습니다.',
                '• 프런트엔드 인터페이스는 HTTPS 암호화 통신을 배포합니다.',
                '• 잠재적인 취약점을 수정하기 위해 종속성 라이브러리를 정기적으로 업데이트합니다.',
                '6.2 사용자 책임',
                '• 사회 공학적 공격이나 피싱 공격을 통한 유출을 방지하기 위해 개인 키와 니모닉 문구를 안전하게 보관하십시오.',
                '• MSX를 사칭하는 악성 웹사이트나 애플리케이션에 주의하십시오.',
            ],
        },
        {
            title: '7. 사용자 책임',
            content: [
                '7.1 자산 보안: 귀하는 지갑 개인 키, 니모닉 문구 및 기타 인증 정보의 기밀을 유지할 전적인 책임이 있습니다. MSX는 개인 키의 유출, 분실 또는 도난으로 인한 자산 손실에 대해 책임을 지지 않습니다.',
                '7.2 준수 의무: 귀하는 세금 보고 및 자본 통제 정책을 포함하되 이에 국한되지 않는 해당 국가/지역의 법률 및 규정을 거래 활동이 준수하도록 해야 합니다.',
                '7.3 금지 행위: 귀하는 이 플랫폼에서 다음과 같은 행위를 해서는 안 됩니다.',
                '• 프로토콜 스마트 계약의 정상적인 운영 방해',
                '• 취약점을 이용한 차익 거래, 공격 또는 사기',
                '• 악성 코드 유포 또는 사이버 범죄 저지',
            ],
        },
        {
            title: '8. 면책 조항',
            content: [
                'MSX의 탈중앙화 특성으로 인해 다음 사항은 보장될 수 없습니다.',
                '• 온체인 거래 데이터의 삭제 또는 수정',
                '• 공개 데이터를 통한 제3자의 사용자 행동 추론 방지',
                '• 통합 서비스(예: 지갑, 크로스체인 브릿지)를 통해 유출된 개인 정보에 대한 통제',
            ],
        },
        {
            title: '9. 아동 개인정보 보호',
            content: [
                'MSX는 법정 성년(일반적으로 만 18세) 미만의 사용자에게 서비스를 제공하지 않습니다. 미성년자가 이 프로토콜을 사용하는 것이 발견되면 당사에 연락하여 관련 온체인 데이터를 삭제하십시오(기술적으로 불가능할 수 있음).',
            ],
        },
        {
            title: '10. 국제 데이터 전송',
            content: [
                '블록체인 네트워크의 글로벌 특성상 온체인 데이터는 모든 관할 구역의 노드에 저장될 수 있습니다. MSX는 데이터의 물리적 저장 위치를 제어하지 않습니다.',
            ],
        },
        {
            title: '11. 협정 업데이트',
            content: [
                '기술적 또는 법적 변화를 반영하기 위해 본 개인정보 보호 협정을 개정할 수 있습니다. 업데이트는 다음 방법을 통해 통지됩니다.',
                '• 웹사이트 게시',
                '• GitHub 저장소의 협정 문서 업데이트',
                '이 프로토콜을 계속 사용하면 개정된 약관에 동의하는 것으로 간주됩니다.',
            ],
        },
        {
            title: '12. 기타',
            content: [
                '• 본 협정은 법률적 조언이 아니며 사용자는 개인정보 위험을 독립적으로 평가해야 합니다.',
                '• 해당 개인정보 보호 규정(예: GDPR, CCPA)을 준수하기 위해 전문 변호사와 상담하는 것이 권장됩니다.',
            ],
        },
    ],
    ru: [
        {
            isMainTitle: true,
            mainTitle: 'Соглашение о защите конфиденциальности MSX',
            updateTime: 'Последнее обновление: 29 августа 2024 г.',
            subTitle:
                'MSX — это полностью децентрализованный протокол торговли цифровыми валютами (далее именуемый «настоящее соглашение»). Мы стремимся защищать конфиденциальность пользователей и четко заявляем о методах обработки данных. Из-за децентрализованного характера данное соглашение значительно отличается от традиционных централизованных платформ. Пожалуйста, внимательно ознакомьтесь со следующим содержанием.',
        },
        {
            title: '1. Принятие условий и раскрытие информации о юридическом лице',
            content: [
                '1.1 Принятие условий: Получая доступ к Протоколу MSX (далее именуемому «Платформа») или используя его, вы подтверждаете, что прочитали, поняли и соглашаетесь соблюдать настоящую Политику конфиденциальности и связанные с ней Условия обслуживания.',
                '1.2 Раскрытие информации о юридическом лице: Платформа принадлежит и номинально публикуется компанией MSX HOLDING LLC. (компания, зарегистрированная в соответствии с законодательством США) в качестве держателя учетной записи разработчика App Store. Ее дочерняя компания, MYSTONKS HOLDING LTD. (компания, зарегистрированная в соответствии с законодательством Канады), выступает в качестве фактического поставщика услуг, ответственного за разработку, эксплуатацию, обслуживание, поддержку пользователей и все сопутствующие услуги Платформы. Используя Платформу, вы устанавливаете сервисные отношения с MYSTONKS HOLDING LTD., которая несет единоличную ответственность за все взаимодействия, связанные с обслуживанием, и обработку данных. Эти отношения регулируются законами Канады и соответствующими налоговыми правилами.',
            ],
        },
        {
            title: '2. Право на использование и регионы с ограниченным доступом',
            content: [
                'В связи с различными нормативными требованиями к защите конфиденциальности и децентрализованным протоколам в разных юрисдикциях, Платформа вводит следующие ограничения доступа:',
                '2.1 Совершеннолетие: Вы должны достичь возраста совершеннолетия, установленного законодательством вашей юрисдикции (обычно 18 лет и старше).',
                '2.2 Регионы с ограниченным доступом: Платформа явно не предоставляет услуги резидентам, гражданам или юридическим лицам, зарегистрированным в следующих странах или регионах:',
                '• Соединенные Штаты;',
                '• Канада;',
                '• Гонконг, Китай;',
                'Санкционные регионы: Любая страна или регион, включенные в санкционные списки, поддерживаемые Организацией Объединенных Наций, Управлением по контролю за иностранными активами Министерства финансов США (OFAC) или другими соответствующими международными организациями.',
                '2.3 Обязательства по соблюдению: Вы заявляете и гарантируете, что не используете Платформу от имени любого лица или организации из вышеупомянутых регионов с ограниченным доступом, и обязуетесь не обходить географические ограничения с помощью VPN или других технических средств.',
            ],
        },
        {
            title: '3. Объем сбора данных',
            content: [
                '3.1 Информация, которая не собирается',
                'MSX не собирает и не хранит следующую информацию о пользователях:',
                '• Идентификационную информацию (например, имя, адрес, номер удостоверения личности, паспорт);',
                '• Контактную информацию (например, электронную почту, номер телефона);',
                '• IP-адрес, идентификаторы устройств или отпечатки браузера;',
                '• Записи транзакций или балансы кошельков (все транзакции совершаются пользователями напрямую через сеть блокчейн).',
                '3.2 Публичные данные в блокчейне',
                'Неотъемлемая природа сетей блокчейн означает, что следующие данные являются общедоступными и неизменяемыми по умолчанию:',
                '• Адреса кошельков пользователей и их хеши транзакций в сети;',
                '• Детали транзакций, выполненных через смарт-контракты (например, тип токена, сумма, временная метка);',
                '• Записи операций в сети при взаимодействии пользователей с протоколом MSX.',
                'Примечание: Вышеуказанные данные могут быть публично запрошены через сторонние обозреватели блокчейна.',
            ],
        },
        {
            title: '4. Использование и передача данных',
            content: [
                '4.1 Цель использования данных',
                'MSX взаимодействует с пользователями исключительно через интерфейсы клиентской части или открытый исходный код, и обработка данных полностью управляется пользователем. Мы можем анализировать анонимизированные данные для:',
                '• Оптимизации производительности протокола и пользовательского опыта;',
                '• Мониторинга безопасности смарт-контрактов;',
                '• Создания глобальной статистики (например, общий объем транзакций, размер пула ликвидности).',
                '4.2 Принципы обмена данными',
                '• Отсутствие обмена с третьими лицами: MSX не будет продавать, сдавать в аренду или передавать пользовательские данные третьим лицам;',
                '• Сотрудничество с правоохранительными органами: По официальному запросу юридически признанного судебного органа мы можем оказать содействие в анализе публичных данных блокчейна в технически осуществимых пределах.',
            ],
        },
        {
            title: '5. Права и выбор пользователя',
            content: [
                '5.1 Защита анонимности',
                'Пользователи могут повысить конфиденциальность следующими методами:',
                '• Использование анонимных адресов кошельков (например, новых адресов);',
                '• Доступ к интерфейсу протокола с использованием инструментов конфиденциальности (например, VPN, браузер Tor);',
                '• Избегание связи личной идентификационной информации с транзакциями в сети.',
                '5.2 Права на контроль данных',
                'Поскольку MSX не хранит пользовательские данные, вы не можете реализовать следующие права через этот протокол:',
                '• Запросы на доступ к данным, их исправление или удаление;',
                '• Переносимость данных;',
                '• Ограничение или возражение против обработки данных.',
            ],
        },
        {
            title: '6. Меры безопасности данных',
            content: [
                '6.1 Технические меры защиты',
                '• Код смарт-контрактов открыт и прошел аудит безопасности третьей стороной;',
                '• Интерфейсы используют зашифрованное соединение HTTPS;',
                '• Регулярное обновление зависимых библиотек для устранения потенциальных уязвимостей.',
                '6.2 Обязанности пользователя',
                '• Защищайте приватные ключи и мнемонические фразы для предотвращения утечек через социальную инженерию или фишинговые атаки;',
                '• Будьте бдительны по отношению к вредоносным веб-сайтам или приложениям, выдающим себя за MSX.',
            ],
        },
        {
            title: '7. Обязанности пользователя',
            content: [
                '7.1 Безопасность активов: Вы несете единоличную ответственность за сохранение конфиденциальности приватных ключей вашего кошелька, мнемонических фраз и другой информации для аутентификации. MSX не несет ответственности за потерю активов, вызванную утечкой, потерей или кражей приватных ключей.',
                '7.2 Обязательства по соблюдению законодательства: Вы должны гарантировать, что ваша торговая деятельность соответствует законам и правилам вашей страны/региона, включая, помимо прочего, налоговую отчетность и политику валютного контроля.',
                '7.3 Запрещенная деятельность: Вы не должны заниматься следующей деятельностью на этой платформе:',
                '• Нарушение нормальной работы смарт-контрактов протокола;',
                '• Использование уязвимостей для арбитража, атак или мошенничества;',
                '• Распространение вредоносного кода или совершение киберпреступлений.',
            ],
        },
        {
            title: '8. Отказ от ответственности',
            content: [
                'Из-за децентрализованного характера MSX следующее не может быть гарантировано:',
                '• Удаление или изменение данных транзакций в сети;',
                '• Предотвращение вывода сторонними лицами поведения пользователей через публичные данные;',
                '• Контроль над личной информацией, утекшей через интегрированные сервисы (например, кошельки, кросс-чейн мосты).',
            ],
        },
        {
            title: '9. Защита конфиденциальности детей',
            content: [
                'MSX не предоставляет услуги пользователям, не достигшим совершеннолетия (обычно 18 лет). Если будет обнаружено, что протокол использует несовершеннолетний, пожалуйста, свяжитесь с нами для удаления соответствующих данных из сети (технически это может быть неосуществимо).',
            ],
        },
        {
            title: '10. Международная передача данных',
            content: [
                'Глобальный характер сетей блокчейн означает, что данные в сети могут храниться на узлах в любой юрисдикции. MSX не контролирует физическое место хранения данных.',
            ],
        },
        {
            title: '11. Обновления соглашения',
            content: [
                'Мы можем пересматривать данное соглашение о конфиденциальности, чтобы отразить технические или юридические изменения. Об обновлениях будет сообщено следующими способами:',
                '• Публикация на веб-сайте;',
                '• Обновление документации соглашения в репозитории GitHub.',
                'Продолжение использования этого протокола означает согласие с пересмотренными условиями.',
            ],
        },
        {
            title: '12. Разное',
            content: [
                '• Настоящее соглашение не является юридической консультацией, и пользователи должны самостоятельно оценивать риски конфиденциальности;',
                '• Рекомендуется проконсультироваться с профессиональным юристом для обеспечения соответствия применимым правилам конфиденциальности (например, GDPR, CCPA).',
            ],
        },
    ],
    es: [
        {
            isMainTitle: true,
            mainTitle: 'Acuerdo de Protección de Privacidad de MSX',
            updateTime: 'Última actualización el 29 de agosto de 2024',
            subTitle:
                "MSX es un protocolo de comercio de moneda digital totalmente descentralizado (en adelante, 'este acuerdo'). Nos comprometemos a proteger la privacidad del usuario y a establecer claramente cómo se procesan los datos. Debido a su naturaleza descentralizada, este acuerdo difiere significativamente de las plataformas centralizadas tradicionales. Lea atentamente el siguiente contenido.",
        },
        {
            title: '1. Aceptación de los Términos y Divulgación de la Entidad',
            content: [
                '1.1 Aceptación de los Términos: Al acceder o utilizar el Protocolo MSX (en adelante, la "Plataforma"), usted reconoce que ha leído, comprendido y aceptado estar sujeto a esta Política de Privacidad y sus Términos de Servicio asociados.',
                '1.2 Divulgación de la Entidad: La Plataforma es propiedad y está publicada nominalmente por MSX HOLDING LLC. (una empresa constituida bajo las leyes de los Estados Unidos) como titular de la cuenta de desarrollador de la App Store. Su afiliada, MYSTONKS HOLDING LTD. (una empresa constituida bajo las leyes de Canadá), actúa como el proveedor de servicios real, responsable del desarrollo, operación, mantenimiento, soporte al usuario y todos los servicios relacionados con la Plataforma. Al utilizar la Plataforma, usted establece una relación de servicio con MYSTONKS HOLDING LTD., que será la única responsable de todas las interacciones relacionadas con el servicio y el procesamiento de datos. Esta relación se rige por las leyes canadienses y las regulaciones fiscales pertinentes.',
            ],
        },
        {
            title: '2. Elegibilidad del Usuario y Jurisdicciones Restringidas',
            content: [
                'En vista de los variados requisitos regulatorios para la protección de la privacidad y los protocolos descentralizados en diferentes jurisdicciones, la Plataforma implementa las siguientes restricciones de acceso:',
                '2.1 Edad Legal: Debe haber alcanzado la mayoría de edad legal requerida por su jurisdicción (generalmente 18 años o más).',
                '2.2 Jurisdicciones Restringidas: La Plataforma explícitamente no presta servicios a residentes, ciudadanos o entidades legales constituidas en los siguientes países o regiones:',
                '• Los Estados Unidos;',
                '• Canadá;',
                '• Hong Kong, China;',
                'Regiones Sancionadas: Cualquier país o región que figure en las listas de sanciones mantenidas por las Naciones Unidas, la Oficina de Control de Activos Extranjeros (OFAC) del Departamento del Tesoro de los EE. UU. u otras organizaciones internacionales pertinentes.',
                '2.3 Obligaciones de Cumplimiento: Usted declara y garantiza que no está utilizando la Plataforma en nombre de ninguna persona o entidad de las regiones restringidas mencionadas anteriormente, y se compromete a no eludir las restricciones geográficas mediante el uso de VPN u otros medios técnicos.',
            ],
        },
        {
            title: '3. Alcance de la Recopilación de Datos',
            content: [
                '3.1 Información No Recopilada',
                'MSX no recopila ni almacena nada de la siguiente información del usuario:',
                '• Información de identidad (p. ej., nombre, dirección, número de identificación, pasaporte);',
                '• Información de contacto (p. ej., correo electrónico, número de teléfono);',
                '• Dirección IP, identificadores de dispositivo o huellas digitales del navegador;',
                '• Registros de transacciones o saldos de billetera (todas las transacciones son completadas directamente por los usuarios a través de la red blockchain).',
                '3.2 Datos Públicos On-Chain',
                'La naturaleza inherente de las redes blockchain significa que los siguientes datos son públicos e inmutables por defecto:',
                '• Direcciones de billetera de usuario y sus hashes de transacción on-chain;',
                '• Detalles de la transacción ejecutada a través de contratos inteligentes (p. ej., tipo de token, cantidad, marca de tiempo);',
                '• Registros de operaciones on-chain de las interacciones del usuario con el protocolo MSX.',
                'Nota: Los datos anteriores pueden ser consultados públicamente por exploradores de blockchain de terceros.',
            ],
        },
        {
            title: '4. Uso y Uso Compartido de Datos',
            content: [
                '4.1 Finalidad del Uso de Datos',
                'MSX interactúa con los usuarios únicamente a través de interfaces de front-end o código de fuente abierta, y el procesamiento de datos está totalmente impulsado por el usuario. Podemos analizar datos anonimizados para:',
                '• Optimizar el rendimiento del protocolo y la experiencia del usuario;',
                '• Monitorear la seguridad de los contratos inteligentes;',
                '• Generar estadísticas globales (p. ej., volumen total de transacciones, tamaño del pool de liquidez).',
                '4.2 Principios de Intercambio de Datos',
                '• No se comparte con terceros: MSX no venderá, alquilará ni compartirá datos de usuario con ningún tercero;',
                '• Cooperación con las autoridades: Si lo solicita formalmente una autoridad judicial legalmente reconocida, podemos ayudar a analizar datos públicos on-chain dentro de los límites técnicamente factibles.',
            ],
        },
        {
            title: '5. Derechos y Opciones del Usuario',
            content: [
                '5.1 Protección del Anonimato',
                'Los usuarios pueden mejorar la privacidad a través de los siguientes métodos:',
                '• Usar direcciones de billetera anónimas (p. ej., direcciones recién generadas);',
                '• Acceder al front-end del protocolo utilizando herramientas de privacidad (p. ej., VPN, navegador Tor);',
                '• Evitar asociar información de identidad personal con transacciones on-chain.',
                '5.2 Derechos de Control de Datos',
                'Dado que MSX no almacena datos de usuario, usted no puede ejercer los siguientes derechos a través de este protocolo:',
                '• Solicitudes de acceso, corrección o eliminación de datos;',
                '• Portabilidad de datos;',
                '• Restricción u objeción al procesamiento de datos.',
            ],
        },
        {
            title: '6. Medidas de Seguridad de Datos',
            content: [
                '6.1 Salvaguardas Técnicas',
                '• El código del contrato inteligente es de fuente abierta y ha sido sometido a auditorías de seguridad de terceros;',
                '• Las interfaces de front-end despliegan comunicación cifrada HTTPS;',
                '• Actualizaciones periódicas de las bibliotecas de dependencia para corregir posibles vulnerabilidades.',
                '6.2 Responsabilidades del Usuario',
                '• Proteja las llaves privadas y las frases mnemotécnicas para evitar filtraciones a través de ingeniería social o ataques de phishing;',
                '• Esté atento a sitios web o aplicaciones maliciosas que se hagan pasar por MSX.',
            ],
        },
        {
            title: '7. Responsabilidades del Usuario',
            content: [
                '7.1 Seguridad de los Activos: Usted es el único responsable de mantener la confidencialidad de las llaves privadas de su billetera, las frases mnemotécnicas y otra información de autenticación. MSX no se hace responsable de las pérdidas de activos causadas por la filtración, pérdida o robo de llaves privadas.',
                '7.2 Obligaciones de Cumplimiento: Debe asegurarse de que sus actividades comerciales cumplan con las leyes y regulaciones de su país/región, incluyendo, entre otros, los informes fiscales y las políticas de control de capital.',
                '7.3 Actividades Prohibidas: No debe realizar las siguientes actividades en esta plataforma:',
                '• Interrumpir el funcionamiento normal de los contratos inteligentes del protocolo;',
                '• Explotar vulnerabilidades para arbitraje, ataques o fraude;',
                '• Difundir código malicioso o cometer delitos cibernéticos.',
            ],
        },
        {
            title: '8. Descargo de Responsabilidad',
            content: [
                'Debido a la naturaleza descentralizada de MSX, no se puede garantizar lo siguiente:',
                '• Eliminación o modificación de datos de transacciones on-chain;',
                '• Prevención de la inferencia de terceros sobre el comportamiento del usuario a través de datos públicos;',
                '• Control sobre la información personal filtrada a través de servicios integrados (p. ej., billeteras, puentes cross-chain).',
            ],
        },
        {
            title: '9. Protección de la Privacidad de los Niños',
            content: [
                'MSX no presta servicios a usuarios menores de la mayoría de edad legal (generalmente 18 años). Si se descubre que un menor utiliza este protocolo, póngase en contacto con nosotros para eliminar los datos on-chain pertinentes (técnicamente puede no ser factible).',
            ],
        },
        {
            title: '10. Transferencias Internacionales de Datos',
            content: [
                'La naturaleza global de las redes blockchain significa que los datos on-chain pueden almacenarse en nodos de cualquier jurisdicción. MSX no controla la ubicación de almacenamiento físico de los datos.',
            ],
        },
        {
            title: '11. Actualizaciones del Acuerdo',
            content: [
                'Podemos revisar este acuerdo de privacidad para reflejar cambios técnicos o legales. Las actualizaciones se notificarán a través de los siguientes métodos:',
                '• Publicación en el sitio web;',
                '• Actualización de la documentación del acuerdo en el repositorio de GitHub.',
                'El uso continuado de este protocolo constituye la aceptación de los términos revisados.',
            ],
        },
        {
            title: '12. Varios',
            content: [
                '• Este acuerdo no constituye asesoramiento legal, y los usuarios deben evaluar los riesgos de privacidad de forma independiente;',
                '• Se recomienda consultar a un abogado profesional para asegurar el cumplimiento de las regulaciones de privacidad aplicables (p. ej., GDPR, CCPA).',
            ],
        },
    ],
    pt: [
        {
            isMainTitle: true,
            mainTitle: 'Acordo de Proteção de Privacidade MSX',
            updateTime: 'Última atualização em 29 de agosto de 2024',
            subTitle:
                "MSX é um protocolo de negociação de moeda digital totalmente descentralizado (doravante referido como 'este acordo'). Estamos comprometidos em proteger a privacidade do usuário e declarar claramente como os dados são processados. Devido à natureza descentralizada, este acordo difere significativamente das plataformas centralizadas tradicionais. Leia atentamente o conteúdo a seguir.",
        },
        {
            title: '1. Aceitação dos Termos e Divulgação da Entidade',
            content: [
                '1.1 Aceitação dos Termos: Ao acessar ou usar o Protocolo MSX (doravante referido como "a Plataforma"), você reconhece que leu, entendeu e concordou em estar vinculado por esta Política de Privacidade e seus Termos de Serviço associados.',
                '1.2 Divulgação da Entidade: A Plataforma é detida e nominalmente publicada pela MSX HOLDING LLC. (uma empresa constituída sob as leis dos Estados Unidos) como titular da conta de desenvolvedor da App Store. Sua afiliada, MYSTONKS HOLDING LTD. (uma empresa constituída sob as leis do Canadá), atua como a prestadora de serviços real, responsável pelo desenvolvimento, operação, manutenção, suporte ao usuário e todos os serviços relacionados à Plataforma. Ao usar a Plataforma, você estabelece uma relação de serviço com a MYSTONKS HOLDING LTD., que será a única responsável por todas as interações relacionadas ao serviço e processamento de dados. Esta relação é regida pelas leis canadenses e regulamentos fiscais relevantes.',
            ],
        },
        {
            title: '2. Elegibilidade do Usuário e Jurisdições Restritas',
            content: [
                'Tendo em vista os variados requisitos regulatórios para proteção de privacidade e protocolos descentralizados em diferentes jurisdições, a Plataforma implementa as seguintes restrições de acesso:',
                '2.1 Idade Legal: Você deve ter atingido a idade legal de maioridade exigida pela sua jurisdição (normalmente 18 anos de idade ou mais).',
                '2.2 Jurisdições Restritas: A Plataforma explicitamente não fornece serviços a residentes, cidadãos ou entidades legais constituídas nos seguintes países ou regiões:',
                '• Estados Unidos;',
                '• Canadá;',
                '• Hong Kong, China;',
                'Regiões Sancionadas: Qualquer país ou região listado em listas de sanções mantidas pelas Nações Unidas, pelo Escritório de Controle de Ativos Estrangeiros (OFAC) do Departamento do Tesouro dos EUA ou outras organizações internacionais relevantes.',
                '2.3 Obrigações de Conformidade: Você declara e garante que não está usando a Plataforma em nome de qualquer pessoa ou entidade das regiões restritas mencionadas acima, e se compromete a não contornar restrições geográficas por meio do uso de VPNs ou outros meios técnicos.',
            ],
        },
        {
            title: '3. Escopo da Coleta de Dados',
            content: [
                '3.1 Informações Não Coletadas',
                'O MSX não coleta ou armazena qualquer uma das seguintes informações do usuário:',
                '• Informações de identidade (ex: nome, endereço, número de identidade, passaporte);',
                '• Informações de contato (ex: e-mail, número de telefone);',
                '• Endereço IP, identificadores de dispositivo ou impressões digitais do navegador;',
                '• Registros de transações ou saldos de carteira (todas as transações são concluídas diretamente pelos usuários através da rede blockchain).',
                '3.2 Dados Públicos On-Chain',
                'A natureza inerente das redes blockchain significa que os seguintes dados são públicos e imutáveis por padrão:',
                '• Endereços de carteira do usuário e seus hashes de transação on-chain;',
                '• Detalhes da transação executados através de contratos inteligentes (ex: tipo de token, valor, registro de data e hora);',
                '• Registros de operação on-chain de interações do usuário com o protocolo MSX.',
                'Nota: Os dados acima podem ser consultados publicamente por exploradores de blockchain de terceiros.',
            ],
        },
        {
            title: '4. Uso e Compartilhamento de Dados',
            content: [
                '4.1 Finalidade do Uso de Dados',
                'O MSX interage com os usuários exclusivamente por meio de interfaces front-end ou código de código aberto, e o processamento de dados é inteiramente orientado pelo usuário. Podemos analisar dados anonimizados para:',
                '• Otimizar o desempenho do protocolo e a experiência do usuário;',
                '• Monitorar a segurança do contrato inteligente;',
                '• Gerar estatísticas globais (ex: volume total de transações, tamanho do pool de liquidez).',
                '4.2 Princípios de Compartilhamento de Dados',
                '• Nenhum compartilhamento com terceiros: O MSX não venderá, alugará ou compartilhará dados de usuários com terceiros;',
                '• Cooperação com a aplicação da lei: Se formalmente solicitado por uma autoridade judicial legalmente reconhecida, podemos ajudar na análise de dados públicos on-chain dentro dos limites tecnicamente viáveis.',
            ],
        },
        {
            title: '5. Direitos e Escolhas do Usuário',
            content: [
                '5.1 Proteção de Anonimato',
                'Os usuários podem aumentar a privacidade através dos seguintes métodos:',
                '• Usar endereços de carteira anônimos (ex: endereços recém-gerados);',
                '• Acessar o front-end do protocolo usando ferramentas de privacidade (ex: VPN, navegador Tor);',
                '• Evitar associar informações de identidade pessoal com transações on-chain.',
                '5.2 Direitos de Controle de Dados',
                'Como o MSX não armazena dados de usuários, você não pode exercer os seguintes direitos através deste protocolo:',
                '• Solicitações de acesso, correção ou exclusão de dados;',
                '• Portabilidade de dados;',
                '• Restrição ou objeção ao processamento de dados.',
            ],
        },
        {
            title: '6. Medidas de Segurança de Dados',
            content: [
                '6.1 Salvaguardas Técnicas',
                '• O código do contrato inteligente é de código aberto e passou por auditorias de segurança de terceiros;',
                '• As interfaces front-end implantam comunicação criptografada HTTPS;',
                '• Atualizações regulares das bibliotecas de dependência para corrigir vulnerabilidades potenciais.',
                '6.2 Responsabilidades do Usuário',
                '• Proteja chaves privadas e frases mnemônicas para evitar vazamentos através de engenharia social ou ataques de phishing;',
                '• Esteja vigilante contra sites ou aplicativos maliciosos que se passam pelo MSX.',
            ],
        },
        {
            title: '7. Responsabilidades do Usuário',
            content: [
                '7.1 Segurança de Ativos: Você é o único responsável por manter a confidencialidade das chaves privadas da sua carteira, frases mnemônicas e outras informações de autenticação. O MSX não é responsável por perdas de ativos causadas pelo vazamento, perda ou roubo de chaves privadas.',
                '7.2 Obrigações de Conformidade: Você deve garantir que suas atividades de negociação cumpram as leis e regulamentos de seu país/região, incluindo, mas não se limitando a, relatórios fiscais e políticas de controle de capital.',
                '7.3 Atividades Proibidas: Você não deve se envolver nas seguintes atividades nesta plataforma:',
                '• Interromper a operação normal dos contratos inteligentes do protocolo;',
                '• Explorar vulnerabilidades para arbitragem, ataques ou fraude;',
                '• Espalhar código malicioso ou cometer crimes cibernéticos.',
            ],
        },
        {
            title: '8. Isenção de Responsabilidade',
            content: [
                'Devido à natureza descentralizada do MSX, o seguinte não pode ser garantido:',
                '• Exclusão ou modificação de dados de transação on-chain;',
                '• Prevenção de inferência de terceiros sobre o comportamento do usuário através de dados públicos;',
                '• Controle sobre informações pessoais vazadas através de serviços integrados (ex: carteiras, pontes cross-chain).',
            ],
        },
        {
            title: '9. Proteção da Privacidade das Crianças',
            content: [
                'O MSX não fornece serviços a usuários abaixo da idade legal de maioridade (normalmente 18 anos). Se for descoberto um menor usando este protocolo, entre em contato conosco para remover os dados on-chain relevantes (tecnicamente pode não ser viável).',
            ],
        },
        {
            title: '10. Transferências Internacionais de Dados',
            content: [
                'A natureza global das redes blockchain significa que os dados on-chain podem ser armazenados em nós em qualquer jurisdição. O MSX não controla o local de armazenamento físico dos dados.',
            ],
        },
        {
            title: '11. Atualizações do Acordo',
            content: [
                'Podemos revisar este acordo de privacidade para refletir mudanças técnicas ou legais. As atualizações serão notificadas através dos seguintes métodos:',
                '• Publicação no site;',
                '• Atualização da documentação do acordo no repositório GitHub.',
                'O uso continuado deste protocolo constitui a aceitação dos termos revisados.',
            ],
        },
        {
            title: '12. Diversos',
            content: [
                '• Este acordo não constitui aconselhamento jurídico, e os usuários devem avaliar os riscos de privacidade de forma independente;',
                '• Recomenda-se consultar um advogado profissional para garantir a conformidade com as regulamentações de privacidade aplicáveis (ex: GDPR, CCPA).',
            ],
        },
    ],
}
const PrivacyProtection = ({ PrivacyProtectionModule, PrivacyProtectionClose }) => {
    const { t, i18n } = useTranslation()
    const data = content[i18n.language || 'en']

    return (
        <Actionsheet
            isOpen={PrivacyProtectionModule}
            snapPoints={[90]}
            onClose={PrivacyProtectionClose}
        >
            <ActionsheetBackdrop className="bg-[#444]" />
            <ActionsheetContent className="bg-[--bg-color] flex-1 border-0">
                <ActionsheetDragIndicatorWrapper>
                    <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                </ActionsheetDragIndicatorWrapper>
                <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{
                        paddingBottom: 150, // 防止最后一行被遮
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
                                    <Text className="mt-[40px] text-[--color-text-subtle]">
                                        {section.subTitle}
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

export default PrivacyProtection
