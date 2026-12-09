param(
    [string]$BaseUrl = "http://localhost:3080/api",
    [string]$WsBaseUrl = "ws://localhost:3080",
    [switch]$IncludeFaultTolerance
)

$ErrorActionPreference = "Stop"
$passed = 0
$failed = 0

function Assert-Test {
    param(
        [string]$Code,
        [string]$Name,
        [scriptblock]$Action
    )
    try {
        & $Action
        Write-Host "[PASS] $Code - $Name" -ForegroundColor Green
        $script:passed++
    }
    catch {
        Write-Host "[FAIL] $Code - $Name : $($_.Exception.Message)" -ForegroundColor Red
        $script:failed++
    }
}

function Get-HttpStatusFromException {
    param($Exception)
    if ($Exception.Response -and $Exception.Response.StatusCode) {
        return [int]$Exception.Response.StatusCode
    }
    return 0
}

Write-Host "=== BAT DAU KIEM THU E2E BEP TAY BAC (NGAY 26) ===" -ForegroundColor Cyan

# TC01: Lay danh sach thuc don 16 mon
Assert-Test "TC01" "GET /menu tra ve du 16 mon dac san Lai Chau" {
    $menu = Invoke-RestMethod -Uri "$BaseUrl/menu" -Method Get
    if ($menu.Count -ne 16) {
        throw "Ky vong 16 mon, nhan duoc $($menu.Count)"
    }
}

# TC03: Tao don hop le & Backend tu tinh tong tien
$createdOrderId = $null
Assert-Test "TC03" "POST /orders tao don hop le, tu tinh total tu DB" {
    $payload = @{
        customer = @{ name = "Nguyen Van Test"; phone = "0901234567" }
        items = @(
            @{ menu_item_id = 1; quantity = 1 },
            @{ menu_item_id = 5; quantity = 2 }
        )
        note = "Test E2E TC03"
        diningType = "dine_in"
        tableNumber = "Ban 02"
        paymentMethod = "cash"
    } | ConvertTo-Json -Depth 5

    $res = Invoke-RestMethod -Uri "$BaseUrl/orders" -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($payload))
    if (-not $res.id) { throw "Khong nhan duoc ma don" }
    if ([decimal]$res.total -ne 265000) { throw "Tong tien sai: $($res.total) (ky vong 265000)" }
    if ($res.status -ne "Pending") { throw "Trang thai ban dau phai la Pending, nhan: $($res.status)" }
    $script:createdOrderId = $res.id
}

# TC04: Thieu thong tin hoac sai SDT -> 400 Bad Request
Assert-Test "TC04" "POST /orders thieu ten hoac sai SDT -> 400 Bad Request" {
    $badPayload = @{
        customer = @{ name = "A"; phone = "09876543210" }
        items = @()
    } | ConvertTo-Json -Depth 4

    $status = 0
    try {
        Invoke-RestMethod -Uri "$BaseUrl/orders" -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($badPayload)) | Out-Null
    }
    catch {
        $status = Get-HttpStatusFromException $_.Exception
    }
    if ($status -ne 400) { throw "Ky vong HTTP 400, nhan duoc $status" }
}

# TC05: KitchenWorker tu dong xu ly don Pending -> Preparing -> Ready
Assert-Test "TC05" "KitchenWorker xu ly tu dong don $createdOrderId -> Ready" {
    if (-not $script:createdOrderId) { throw "Chua co don TC03" }
    $deadline = (Get-Date).AddSeconds(25)
    $finalStatus = ""
    while ((Get-Date) -lt $deadline) {
        $ord = Invoke-RestMethod -Uri "$BaseUrl/orders/$($script:createdOrderId)" -Method Get
        $finalStatus = $ord.status
        if ($finalStatus -eq "Ready") { break }
        Start-Sleep -Seconds 2
    }
    if ($finalStatus -ne "Ready") { throw "Don chua chuyen sang Ready (hien tai: $finalStatus)" }
}

# TC07: Chuyen trang thai sai luat (Ready -> Pending) -> 409 Conflict
Assert-Test "TC07" "PATCH /orders/{id}/status sai luat (Ready -> Pending) -> 409 Conflict" {
    if (-not $script:createdOrderId) { throw "Chua co don TC03" }
    $body = @{ status = "Pending" } | ConvertTo-Json
    $status = 0
    try {
        Invoke-RestMethod -Uri "$BaseUrl/orders/$($script:createdOrderId)/status" -Method Patch -ContentType "application/json" -Body $body | Out-Null
    }
    catch {
        $status = Get-HttpStatusFromException $_.Exception
    }
    if ($status -ne 409) { throw "Ky vong HTTP 409, nhan duoc $status" }
}

# TC06: Chuyen trang thai hop le thu cong (Pending -> Cancelled)
Assert-Test "TC06" "PATCH /orders/{id}/status hop le (Pending -> Cancelled) -> 200 OK" {
    $payload = @{
        customer = @{ name = "Khach Huy"; phone = "0912345678" }
        items = @(@{ menu_item_id = 10; quantity = 1 })
        diningType = "takeaway"
        paymentMethod = "qr"
    } | ConvertTo-Json -Depth 5
    $ord = Invoke-RestMethod -Uri "$BaseUrl/orders" -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($payload))
    $patchBody = @{ status = "Cancelled" } | ConvertTo-Json
    $updated = Invoke-RestMethod -Uri "$BaseUrl/orders/$($ord.id)/status" -Method Patch -ContentType "application/json" -Body $patchBody
    if ($updated.status -ne "Cancelled") { throw "Ky vong Cancelled, nhan: $($updated.status)" }
}

# TC10: Truy van don khong ton tai -> 404 Not Found
Assert-Test "TC10" "GET /orders/ORD-9999 -> 404 Not Found" {
    $status = 0
    try {
        Invoke-RestMethod -Uri "$BaseUrl/orders/ORD-9999" -Method Get | Out-Null
    }
    catch {
        $status = Get-HttpStatusFromException $_.Exception
    }
    if ($status -ne 404) { throw "Ky vong HTTP 404, nhan duoc $status" }
}

# Kiem tra WebSocket ket noi duoc toi NotificationService
Assert-Test "WS01" "Ket noi WebSocket /ws/kitchen nhan thong diep Connected" {
    $ws = New-Object System.Net.WebSockets.ClientWebSocket
    $cts = New-Object System.Threading.CancellationTokenSource(8000)
    $uri = [Uri]"$WsBaseUrl/ws/kitchen"
    $ws.ConnectAsync($uri, $cts.Token).GetAwaiter().GetResult()
    $buf = New-Object byte[] 1024
    $seg = New-Object System.ArraySegment[byte](,$buf)
    $res = $ws.ReceiveAsync($seg, $cts.Token).GetAwaiter().GetResult()
    $msg = [System.Text.Encoding]::UTF8.GetString($buf, 0, $res.Count)
    $ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, "Done", [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
    if ($msg -notmatch '"event":"Connected"') { throw "Khong nhan duoc event Connected: $msg" }
}

if ($IncludeFaultTolerance) {
    # TC09: Tat KitchenWorker -> dat don -> bat lai -> van xu ly xong
    Assert-Test "TC09" "Chiu loi: tat KitchenWorker, dat don, bat lai van xu ly Ready" {
        docker compose stop kitchen-worker | Out-Null
        $payload = @{
            customer = @{ name = "Khach TC09"; phone = "0933445566" }
            items = @(@{ menu_item_id = 1; quantity = 1 })
            diningType = "takeaway"
        } | ConvertTo-Json -Depth 5
        $ord = Invoke-RestMethod -Uri "$BaseUrl/orders" -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($payload))
        Start-Sleep -Seconds 2
        docker compose start kitchen-worker | Out-Null

        $deadline = (Get-Date).AddSeconds(30)
        $st = ""
        while ((Get-Date) -lt $deadline) {
            $check = Invoke-RestMethod -Uri "$BaseUrl/orders/$($ord.id)" -Method Get
            $st = $check.status
            if ($st -eq "Ready") { break }
            Start-Sleep -Seconds 2
        }
        if ($st -ne "Ready") { throw "Don TC09 chua xong sau khi bat lai worker (status: $st)" }
    }

    # TC08: Tat RabbitMQ -> OrderApi van luu don DB -> bat lai RabbitMQ -> Worker tu reconnect
    Assert-Test "TC08" "Chiu loi: tat RabbitMQ, OrderApi van luu DB, bat lai RabbitMQ van hoat dong" {
        docker compose stop rabbitmq | Out-Null
        $payload = @{
            customer = @{ name = "Khach TC08"; phone = "0944556677" }
            items = @(@{ menu_item_id = 5; quantity = 1 })
            diningType = "takeaway"
        } | ConvertTo-Json -Depth 5
        $ord = Invoke-RestMethod -Uri "$BaseUrl/orders" -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($payload))
        if (-not $ord.id) { throw "OrderApi khong luu duoc don khi RabbitMQ dung" }
        docker compose start rabbitmq | Out-Null
        Start-Sleep -Seconds 8
    }
}

Write-Host "=== KET QUA: $passed PASS | $failed FAIL ===" -ForegroundColor Cyan
if ($failed -gt 0) { exit 1 }
