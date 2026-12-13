# 02 ゲームルール

## 1. サプライチェーン

注文の流れ:

```text
Customer
   ↓ demand
Retailer
   ↓ order
Wholesaler
   ↓ order
Distributor
   ↓ order
Factory
```

商品の流れ:

```text
Factory
   ↓ shipment
Distributor
   ↓ shipment
Wholesaler
   ↓ shipment
Retailer
   ↓ sales
Customer
```

## 2. 1ターン

1ターン = 1週間。
総ターン数 = 20週。

## 3. 顧客需要

MVPでは固定。

```text
Week 1〜4  : 4 units
Week 5〜20 : 8 units
```

顧客需要はRetailerにのみ直接到着する。他の役割は未来需要を直接参照できない。

## 4. 初期状態

全役で安定状態から開始する。

```text
Retailer    inventory 12
Wholesaler  inventory 12
Distributor inventory 12
Factory     inventory 12
backlog     0
initial flow 4
```

初期パイプライン例:

```text
shipmentPipeline = [4, 4]
orderPipeline = [4]
factoryProductionPipeline = [4, 4]
```

配列先頭が最も早く到着する値。

## 5. 遅延

### 注文情報

Retailer / Wholesaler / Distributor の発注は上流へ1週後に到着。

```text
ORDER_LEAD_TIME = 1
```

### 商品配送

上流から発送された商品は下流へ2週後に到着。

```text
SHIPMENT_LEAD_TIME = 2
```

### 工場生産

Factoryが今週決定した生産数は2週後にFactory在庫へ入る。

```text
PRODUCTION_LEAD_TIME = 2
```

## 6. 週の処理順

### Phase A: パイプライン進行

1. 注文パイプラインを進める。
2. 配送パイプラインを進める。
3. 工場生産パイプラインを進める。
4. 到着商品を在庫へ加える。
5. 到着注文を今週受注として設定する。
6. Factoryでは完成生産物を在庫へ加える。

### Phase B: 需要・受注確定

- Retailer: 顧客需要
- Wholesaler: Retailerから届いた注文
- Distributor: Wholesalerから届いた注文
- Factory: Distributorから届いた注文

### Phase C: 出荷

```text
requiredQuantity = receivedOrder + previousBacklog
shipment = min(inventory, requiredQuantity)
inventory -= shipment
backlog = requiredQuantity - shipment
```

Retailerの出荷は顧客への販売であり配送パイプラインへ入れない。
Wholesaler / Distributor / Factory の出荷は下流の配送パイプラインへ登録する。

## 7. 意思決定

- Retailer: Wholesalerへの発注数量
- Wholesaler: Distributorへの発注数量
- Distributor: Factoryへの発注数量
- Factory: 今週の生産指示数量

## 8. 発注登録

Retailer / Wholesaler / Distributor の発注は上流の `orderPipeline` に登録。
Factoryの生産指示は `productionPipeline` に登録。

すべて0以上の整数。

## 9. 輸送中在庫

```text
inboundPipelineTotal = sum(shipmentPipeline)
```

UIでは少なくとも、1週後と2週後の到着予定を分けて表示する。

## 10. コスト

```text
holdingCost = inventory * 1
backlogCost = backlog * 2
weeklyCost = holdingCost + backlogCost
totalCost += weeklyCost
```

チーム累計:

```text
chainTotalCost = sum(stage.totalCost)
```

## 11. 履歴

各週終了時に保存:

- inventory
- backlog
- receivedOrder
- shipped
- decision
- inboundPipelineTotal
- weeklyCost
- totalCost

ゲーム全体:

- customerDemand
- chainTotalCost

## 12. 週終了

1. 履歴保存
2. week + 1
3. Week 20処理後ならResult
4. それ以外は次ターン

## 13. ゲーム終了

表示:

- プレイヤー累計コスト
- チーム累計コスト
- 最大在庫
- 最大バックオーダー
- 最大発注 / 生産量
- 需要履歴
- 在庫履歴
- 発注履歴

## 14. 情報制約

プレイヤーに常時表示してよい:

- 自分の在庫
- 自分のバックオーダー
- 今週自分に届いた注文 / 需要
- 今週自分に届いた商品
- 自分の到着予定パイプライン
- 自分の過去発注量
- 自分のコスト
- 現在週

原則非表示:

- 他役の正確な在庫
- 他役の正確なバックオーダー
- 他役の今週未確定発注
- 未来の顧客需要
- NPC内部計算値

ゲーム終了時は全体履歴を表示してよい。

## 15. 数量制約

- 整数
- 0以上
- UI入力上限999
- 在庫とバックオーダーは負数禁止
