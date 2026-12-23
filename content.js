// Teaching content. Study material, not advice. Facts in STORIES come from Lesson 1 (prices: Yahoo EOD, 2026-12-22).
const ASOF = "Dec 22, 2026";

// Glossary: k = term, a = aliases, p = plain English, w = why it matters, l = CFA Level III link (optional)
const GLOSSARY = [
 {k:"guidance",p:"The company's own forecast for coming quarters.",w:"Stocks move on guidance versus what the market expected, not on the past quarter.",l:"Expectations and market efficiency"},
 {k:"priced in",a:["priced-in","pricing perfection"],p:"The market already built the good (or bad) news into today's price.",w:"A 'beat' can still sell off if investors hoped for more. Price = expectations, not facts."},
 {k:"hindsight bias",a:["outcome bias"],p:"Believing a result was predictable (or the decision was good) because you now know how it ended.",w:"Judge a decision by the information and risk you had at the time, not by the result.",l:"Behavioral finance"},
 {k:"drawdown",a:["max drawdown","drawdowns"],p:"The fall from a peak to a later low, in percent.",w:"It is the pain test. Broadcom fell 39.5% peak to trough in a year in which it is still up big.",l:"Risk objective: ability and willingness to take risk"},
 {k:"implied volatility",a:["IV"],p:"How big a move the options market is pricing in, as a yearly percentage.",w:"High IV makes options expensive. Before earnings IV is high; it collapses after (IV crush)."},
 {k:"IV crush",p:"Implied volatility dropping sharply right after an event such as earnings.",w:"A long option can lose money even if you guessed the direction right, because the 'fear premium' vanishes."},
 {k:"delta",p:"How much an option's price moves for a $1 move in the stock. A 0.50 delta call gains about $0.50.",w:"Also a rough chance the option finishes in the money, and your share-equivalent exposure."},
 {k:"theta",p:"Time decay: how much value an option loses each day just from time passing.",w:"Buyers fight theta; sellers collect it."},
 {k:"vega",p:"How much an option's price changes when implied volatility moves 1 point.",w:"Long options are long vega: they gain when fear rises, lose when it falls."},
 {k:"premium",p:"The price of an option.",w:"Buyers pay it, sellers keep it. It is the most you can lose when you only buy an option."},
 {k:"strike",a:["strike price"],p:"The price at which an option lets you buy (call) or sell (put) the stock.",w:"Strike versus current price decides if an option is in, at or out of the money."},
 {k:"breakeven",p:"The stock price at expiry where you neither make nor lose money on the trade.",w:"Tells you how far the stock must move for the trade to pay."},
 {k:"covered call",p:"Own 100 shares and sell a call above today's price. You collect premium and give up gains above the strike.",w:"An income strategy. It works in flat or slowly rising markets and lags big rallies.",l:"Options overlays for income"},
 {k:"protective put",p:"Own shares and buy a put below today's price. It is insurance with a premium.",w:"Caps your loss at the put's strike, at the cost of the premium each time you renew it.",l:"Downside protection"},
 {k:"collar",p:"Shares plus a bought put plus a sold call. The call premium pays for the put.",w:"Low-cost protection on a big winner, in exchange for capped upside.",l:"Hedging concentrated positions"},
 {k:"bull call spread",p:"Buy a call and sell a higher call. Cheaper than a plain call, but gains are capped.",w:"Defined risk bullish bet: you can only lose what you paid."},
 {k:"cash-secured put",p:"Sell a put and keep cash to buy the shares if assigned.",w:"You are paid to wait for a lower price, but you still own the downside."},
 {k:"straddle",p:"Buy a call and a put at the same strike. You profit from a big move either way.",w:"Its price is the market's implied move. If you expect a smaller move, the straddle loses."},
 {k:"implied move",p:"The size of a stock move (in percent) that the options market is pricing, often read from the straddle price.",w:"Compare it with the stock's typical earnings move to see whether options are cheap or rich."},
 {k:"IPS",a:["investment policy statement"],p:"Investment Policy Statement: a written plan with your return goal, risk limits, time horizon, liquidity needs, taxes, and special constraints.",w:"It comes before any investment. Allocation follows from the IPS, not from whatever is hot.",l:"The core of Level III"},
 {k:"strategic asset allocation",a:["SAA","asset allocation"],p:"Your long-run target mix across stocks, bonds, alternatives and cash.",w:"Allocation explains most of the difference in long-run portfolio results, more than stock picking.",l:"Portfolio construction"},
 {k:"core-satellite",a:["core and satellite","core"],p:"A low-cost index core (most of the money) plus smaller, higher-conviction satellites.",w:"Keeps costs and risk controlled while leaving room for ideas."},
 {k:"risk budget",p:"How much total risk the portfolio can take, split among positions so no single bet can break the plan.",w:"Size a position so its worst realistic gap fits inside the budget."},
 {k:"position sizing",a:["position size"],p:"Deciding how much money goes into each holding.",w:"Often matters more than what you buy. A great idea at 40% is a bad portfolio."},
 {k:"concentration",p:"Too much of the portfolio in one stock, sector or theme.",w:"It is how a good theme (AI) becomes a drawdown you cannot hold through."},
 {k:"correlation",p:"How closely two investments move together, from -1 (opposite) to +1 (in lockstep).",w:"Diversification only helps when correlations are low, and correlations rise in crashes.",l:"Diversification"},
 {k:"rebalancing",a:["rebalance"],p:"Selling what grew and buying what lagged to return to your target mix.",w:"A discipline that sells high and buys low and keeps risk from drifting."},
 {k:"liquid alternatives",a:["liquid alts","liquid alt"],p:"Fund versions of hedge-fund style strategies (managed futures, market neutral, long/short) that you can sell daily.",w:"Judge them by what they hold, fees, and how they behave in a drawdown, not by the label.",l:"Alternative investments"},
 {k:"managed futures",a:["trend following"],p:"A strategy that follows price trends across futures markets (bonds, currencies, commodities, stocks), long or short.",w:"Often profits in prolonged crashes, but can whipsaw in choppy markets."},
 {k:"market neutral",p:"Long and short positions sized to cancel out overall market exposure.",w:"Aims for return independent of the market. Returns are usually modest, fees can eat them."},
 {k:"private markets",a:["private equity","private credit"],p:"Investments not traded on an exchange: private equity (buying companies) and private credit (lending to them).",w:"Higher illiquidity premium, but you cannot sell on a bad day, and reported values lag the real ones.",l:"Illiquid alternatives"},
 {k:"private credit",p:"Loans made directly to mid-sized companies by funds, not banks.",w:"Pays higher yields, but the loans are illiquid while some funds promise periodic withdrawals."},
 {k:"redemption",a:["redemptions","redemption requests","withdrawal requests"],p:"An investor asking a fund to return their money.",w:"When many ask at once, a fund holding illiquid assets cannot pay everyone."},
 {k:"gate",a:["gates","gated","limited redemptions","restricting redemptions"],p:"A fund limiting payouts when withdrawal requests exceed its cap (for example 5% of assets a quarter).",w:"You may be stuck. It is the main risk of semi-liquid private funds."},
 {k:"liquidity mismatch",p:"Holding illiquid assets inside a vehicle that promises easy withdrawals.",w:"The root of bank runs and fund gates. Check it before buying any 'semi-liquid' fund."},
 {k:"J-curve",p:"Private funds usually show early losses (fees, slow deployment) before gains show up later.",w:"Do not judge a private fund in year one, and do not count on cash back early."},
 {k:"export controls",p:"Government limits on selling certain technology (such as advanced chips) to certain countries.",w:"Cuts a chipmaker's addressable sales, so analysts lower revenue estimates."},
 {k:"HBM",a:["high-bandwidth memory"],p:"High-bandwidth memory: very fast memory stacked next to AI chips.",w:"Demand from AI accelerators makes it scarce and profitable for Micron."},
 {k:"cyclical",p:"A business whose profits swing with supply and demand cycles (memory chips, steel, airlines).",w:"Cyclical stocks often peak when profits look best. Investors watch whether growth is still accelerating."},
 {k:"ETF",p:"Exchange-traded fund: a basket of investments you buy like a single stock.",w:"Cheap diversification. Check what it holds, its fee and how closely it tracks its index."},
 {k:"SPY",p:"An ETF tracking the S&P 500, the 500 largest US companies.",w:"The standard yardstick for 'the US stock market'."},
 {k:"QQQ",p:"An ETF tracking the Nasdaq-100: big tech-heavy US growth stocks.",w:"More concentrated in AI and tech than SPY."},
 {k:"VIX",a:["^VIX"],p:"An index of expected S&P 500 volatility over the next 30 days, from option prices.",w:"Called the fear gauge. Around 12-15 is calm, above 30 is stress."},
 {k:"10-year yield",a:["^TNX","TNX"],p:"The interest rate on a 10-year US government bond.",w:"The 'risk-free' benchmark. Higher yields pull down stock valuations and bond prices."},
 {k:"CAD=X",p:"The USD/CAD exchange rate: Canadian dollars per one US dollar.",w:"For a Canadian investor, holding US assets means taking currency risk."},
 {k:"benchmark",p:"The index you compare your results against (for example SPY).",w:"A gain means little until you compare it with the benchmark and the risk taken."},
 {k:"Sharpe ratio",p:"Return above cash divided by volatility: return earned per unit of risk.",w:"Higher is better. It is how managers compare portfolios with different risk."},
 {k:"volatility",a:["vol"],p:"How much an investment's price swings, usually the yearly standard deviation.",w:"The common measure of risk, though it misses illiquidity and gaps."},
 {k:"tail hedge",a:["tail risk"],p:"A position (such as far-out-of-the-money puts) that pays off in rare crashes.",w:"It costs a little every year and is meant to lose most years."},
 {k:"TFSA",p:"Canada's Tax-Free Savings Account: growth and withdrawals are tax-free.",w:"Where you hold investments matters as much as what you hold. Check option and US-dividend rules."},
 {k:"RRSP",p:"Canada's Registered Retirement Savings Plan: contributions are deductible, growth is taxed on withdrawal.",w:"Often the better home for US dividend stocks because of treaty treatment. Verify current rules."}
];

// News stories, explained. Never a bare headline.
const STORIES = [
 {id:"avgo",tag:"Chips",title:"Broadcom jumped on earnings. Was buying before it smart?",
  what:"Broadcom reported results and AI revenue guidance that beat expectations. The stock rose 8.7% in one day. It closed at $316.37 on Dec 9, just before the report, and $399.79 on Dec 21.",
  why:"Buying at that Dec 9 close would be up 26.4% now. But the same week AMD fell about 4% on the same theme. Before the report you faced a coin-flip gap. The win does not prove the decision was good: that is hindsight bias. Broadcom is also still 17% below its 52-week high and fell 39.5% from peak to trough this year.",
  watch:"Does guidance keep rising, or has the market priced in perfection?",
  q:{q:"You bought Broadcom the day before earnings and made 26%. Was it a good decision?",a:"You can't tell from the result. Judge it by the risk you took and whether the position size fit your plan. A coin flip that lands your way is still a coin flip."}},
 {id:"mu",tag:"Chips",title:"Micron beat, then fell. Why?",
  what:"Micron reported a $63.61B quarter and said its HBM memory is sold out through 2027. The stock still closed at $859.81 on earnings day and fell to $800 by Dec 21 (-7.0%). It is down 34% from its 52-week high but up 189% in a year.",
  why:"The market already priced in great news. Memory is cyclical, so investors worry about the peak and ask whether growth is still accelerating. Micron also flagged export controls and weak China consumer demand. A strong result can sell off when expectations are higher than the result.",
  watch:"Memory prices, HBM supply deals, and any export-control change.",
  q:{q:"Why can a company beat forecasts and its stock fall?",a:"Price already contains expectations. What moves it is the result versus those expectations, and the outlook, not the result alone."}},
 {id:"export",tag:"Policy",title:"The House voted to tighten chip export limits",
  what:"On Dec 21 a New York Times headline reported the House voting unanimously to tighten chip export restrictions. I found no source confirming a Senate vote, so this is not law. A bill needs both chambers and a signature.",
  why:"Tighter export controls cut sales to China for US chipmakers, which Micron already named as a headwind. For a portfolio it adds policy risk to the AI trade you may hold through ETFs and single stocks.",
  watch:"Senate action, and whether the bill carries exceptions for allied countries.",
  q:{q:"Does a unanimous House vote make the export rules law?",a:"No. Both chambers must pass it and the President must sign. Treat it as a risk rising, not an event that has happened."}},
 {id:"private",tag:"Private markets",title:"Private credit funds limit withdrawals",
  what:"Morgan Stanley's North Haven Private Income fund ($6bn) limited redemptions for a fourth quarter: holders asked to withdraw 9.1% of shares. In Australia, Metrics is restricting redemptions until April 2028. BlackRock's flagship private credit fund saw fewer requests (Dec 16).",
  why:"These funds lend to mid-sized companies and hold illiquid loans, but promise periodic withdrawals. When too many ask at once, the fund pays only up to its cap. That is a liquidity mismatch, and it means money you thought was available can be stuck for years.",
  watch:"Whether requests keep rising, and whether other funds start gating.",
  q:{q:"Why can a private credit fund say no to your withdrawal?",a:"Its loans cannot be sold quickly, so it caps payouts (a gate) to protect remaining investors from forced sales."}}
];

// Asset-class guides for the Learn tab
const GUIDES = [
 {n:"Stocks",r:"Ownership of a company. Growth engine of the portfolio.",f:"Concentration, earnings gaps, and cycles. A great company can still fall 40% from peak.",j:"Size each position by worst realistic gap. Keep single stocks as satellites (max about 3% each in a moderate plan)."},
 {n:"ETFs",r:"Cheap, diversified building blocks for the core: global stocks, bonds, sectors, themes.",f:"Hidden concentration (top 10 holdings), thematic funds that are just a few stocks, and tracking error.",j:"Look at fee, holdings, top-10 weight, and what the index actually contains."},
 {n:"Options",r:"Tools to change a payoff: income, insurance, or defined-risk bets.",f:"Time decay, IV crush, and sizing: a bought option can go to zero.",j:"Use on positions you already own first. Size by the maximum loss, not the hoped-for gain."},
 {n:"Liquid alternatives",r:"Diversifiers that behave differently from stocks and bonds in a drawdown.",f:"Fees, hidden equity exposure, and 'alternative' funds that fall with the market anyway.",j:"Check what they hold and how they did in 2022 and in the last sell-off, not the brochure."},
 {n:"Private markets",r:"Illiquidity premium: extra return for locking money up.",f:"Cannot sell on a bad day, gates, reported values that lag reality, high fees, J-curve.",j:"Only money you will not need. Cap the total, and read the redemption terms before the return."}
];

// Quiz
const QUIZ = [
 {q:"Your IPS says you can accept a 25% drawdown. Your portfolio's worst scenario is -34%. What do you do first?",o:["Hold and hope","Cut the riskiest sleeve or add a diversifier","Add more AI stocks"],a:1,e:"Allocation follows the IPS. If the stress test breaks your limit, change the portfolio, not the limit."},
 {q:"A private fund caps withdrawals at 5% per quarter. 9% of holders ask to withdraw. What happens?",o:["Everyone gets paid","Payouts are cut back (a gate)","The fund shuts and returns everything"],a:1,e:"Requests above the cap are cut back. Illiquid loans cannot be sold quickly."},
 {q:"You own 100 shares and sell a call above the price. What have you given up?",o:["Downside protection","Gains above the strike","Your dividends"],a:1,e:"A covered call collects premium and caps gains at the strike."},
 {q:"A stock beats earnings and falls. The best explanation is...",o:["The market is irrational","Expectations were higher than the result","The data was wrong"],a:1,e:"Price contains expectations. Surprise versus expectation is what moves it."},
 {q:"Why does correlation matter more in a crash?",o:["It falls to zero","Assets that looked different often fall together","Bonds always rise"],a:1,e:"Correlations tend to rise in stress, so diversification helps less than the calm-market numbers suggest."}
];
