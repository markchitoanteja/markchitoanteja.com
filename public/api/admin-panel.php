<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/app/bootstrap/app.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');

function adminPanelRespond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode(
        $data,
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
    );
    exit;
}

function adminPanelTables(): array
{
    return [
        'settings' => [
            'label' => 'Settings',
            'primary' => 'key',
            'columns' => ['key', 'value'],
            'read' => ['key', 'value']
        ],
        'projects' => [
            'label' => 'Projects',
            'primary' => 'id',
            'columns' => [
                'slug', 'title', 'category', 'description', 'technologies',
                'image_url', 'project_url', 'github_url', 'sort_order',
                'is_published', 'status', 'contribution', 'highlights',
                'implementation'
            ],
            'read' => [
                'id', 'slug', 'title', 'category', 'description',
                'technologies', 'image_url', 'project_url', 'github_url',
                'sort_order', 'is_published', 'status', 'contribution',
                'highlights', 'implementation'
            ]
        ],
        'project_images' => [
            'label' => 'Project images',
            'primary' => 'id',
            'columns' => ['project_id', 'image_path', 'is_main', 'sort_order'],
            'read' => [
                'id', 'project_id', 'image_path', 'is_main', 'sort_order',
                'created_at'
            ]
        ],
        'skills' => [
            'label' => 'Skills',
            'primary' => 'id',
            'columns' => ['category', 'description', 'items', 'sort_order'],
            'read' => ['id', 'category', 'description', 'items', 'sort_order']
        ],
        'journey' => [
            'label' => 'Journey development areas',
            'primary' => 'id',
            'columns' => [
                'label', 'title', 'description', 'icon', 'tags',
                'sort_order', 'is_published'
            ],
            'read' => [
                'id', 'label', 'title', 'description', 'icon', 'tags',
                'sort_order', 'is_published'
            ]
        ],
        'professional_experience' => [
            'label' => 'Experience',
            'primary' => 'id',
            'columns' => [
                'record_key', 'organization', 'role', 'engagement_type',
                'period', 'location', 'description', 'verification_note',
                'sort_order', 'is_published'
            ],
            'read' => [
                'id', 'record_key', 'organization', 'role', 'engagement_type',
                'period', 'location', 'description', 'verification_note',
                'sort_order', 'is_published'
            ]
        ],
        'education' => [
            'label' => 'Education',
            'primary' => 'id',
            'columns' => [
                'record_key', 'qualification', 'institution', 'attendance',
                'description', 'sort_order', 'is_published'
            ],
            'read' => [
                'id', 'record_key', 'qualification', 'institution',
                'attendance', 'description', 'sort_order', 'is_published'
            ]
        ],
        'credentials' => [
            'label' => 'Credentials',
            'primary' => 'id',
            'columns' => [
                'record_key', 'title', 'issuer', 'details',
                'verification_note', 'sort_order', 'is_published'
            ],
            'read' => [
                'id', 'record_key', 'title', 'issuer', 'details',
                'verification_note', 'sort_order', 'is_published'
            ]
        ],
        'contact_messages' => [
            'label' => 'Contact messages',
            'primary' => 'id',
            'columns' => ['name', 'email', 'subject', 'message', 'status'],
            'read' => [
                'id', 'name', 'email', 'subject', 'message', 'status',
                'ip_address', 'user_agent', 'created_at'
            ]
        ],
        'assistant_conversations' => [
            'label' => 'AI conversations',
            'primary' => 'id',
            'columns' => [
                'question', 'answer', 'response_status', 'response_source',
                'provider', 'model', 'fallback_reason', 'category'
            ],
            'read' => [
                'id', 'question', 'answer', 'response_status',
                'response_source', 'provider', 'model', 'fallback_reason',
                'category', 'created_at'
            ]
        ],
        'assistant_fallback_answers' => [
            'label' => 'Assistant knowledge',
            'primary' => 'answer_key',
            'columns' => [
                'answer_key', 'keywords_json', 'answer', 'sort_order'
            ],
            'read' => [
                'answer_key', 'keywords_json', 'answer', 'sort_order'
            ]
        ],
        'admins' => [
            'label' => 'Admin accounts',
            'primary' => 'id',
            'columns' => ['username', 'password'],
            'read' => ['id', 'username', 'created_at']
        ],
        'visitor_events' => [
            'label' => 'Visitor activity',
            'primary' => 'id',
            'columns' => [],
            'read' => [
                'id', 'visitor_id', 'event_type', 'page', 'target',
                'ip_address', 'device_type', 'browser', 'operating_system',
                'timezone', 'language', 'created_at'
            ],
            'read_only' => true,
            'order_by' => 'created_at',
            'order_direction' => 'DESC'
        ]
    ];
}

function adminPanelCsrfValid(array $request): bool
{
    $submitted = $request['csrf_token'] ?? '';
    $expected = $_SESSION['admin_panel_csrf'] ?? '';

    return is_string($submitted) &&
        is_string($expected) &&
        $submitted !== '' &&
        hash_equals($expected, $submitted);
}

function adminPanelRequireCsrf(array $request): void
{
    if (!adminPanelCsrfValid($request)) {
        adminPanelRespond(419, [
            'success' => false,
            'message' => 'Your session expired. Refresh the page and try again.'
        ]);
    }
}

function adminPanelClearAuthentication(): void
{
    unset(
        $_SESSION['admin_id'],
        $_SESSION['admin_username'],
        $_SESSION['admin_password_change_required'],
        $_SESSION['admin_panel_last_activity']
    );
}

function adminPanelRequireLogin(): void
{
    $lastActivity = (int) ($_SESSION['admin_panel_last_activity'] ?? 0);
    if (
        empty($_SESSION['admin_id']) ||
        $lastActivity === 0 ||
        time() - $lastActivity > 1800
    ) {
        adminPanelClearAuthentication();
        adminPanelRespond(401, [
            'success' => false,
            'authenticated' => false,
            'message' => 'Your admin session expired. Sign in again.'
        ]);
    }

    $statement = db()->prepare('SELECT username FROM admins WHERE id = ? LIMIT 1');
    $statement->execute([(int) $_SESSION['admin_id']]);
    $username = $statement->fetchColumn();
    if ($username === false) {
        adminPanelClearAuthentication();
        adminPanelRespond(401, [
            'success' => false,
            'authenticated' => false,
            'message' => 'This admin account is no longer available. Sign in again.'
        ]);
    }

    $_SESSION['admin_username'] = (string) $username;
    $_SESSION['admin_panel_last_activity'] = time();
}

function adminPanelRequireRotationComplete(): void
{
    if (!empty($_SESSION['admin_password_change_required'])) {
        adminPanelRespond(403, [
            'success' => false,
            'password_change_required' => true,
            'message' => 'Change the seeded admin password before continuing.'
        ]);
    }
}

function adminPanelQuoteIdentifier(string $identifier): string
{
    return '"' . str_replace('"', '""', $identifier) . '"';
}

function adminPanelNormalizeRecord(
    PDO $pdo,
    string $table,
    array $fields,
    array $allowedFields
): array {
    $normalized = [];
    $schema = $pdo->query(
        'PRAGMA table_info(' . adminPanelQuoteIdentifier($table) . ')'
    )->fetchAll(PDO::FETCH_ASSOC);
    $types = [];

    foreach ($schema as $column) {
        $name = (string) $column['name'];
        $types[$name] = strtoupper((string) $column['type']);
        if (
            in_array($name, $allowedFields, true) &&
            ((bool) $column['notnull'] && $column['dflt_value'] === null ||
                (int) $column['pk'] > 0) &&
            (!array_key_exists($name, $fields) ||
                $fields[$name] === null ||
                is_string($fields[$name]) && trim($fields[$name]) === '')
        ) {
            adminPanelRespond(422, [
                'success' => false,
                'message' => $name . ' is required.'
            ]);
        }
    }

    foreach ($allowedFields as $field) {
        if (!array_key_exists($field, $fields)) {
            continue;
        }

        $value = $fields[$field];
        if (is_array($value) || is_object($value)) {
            adminPanelRespond(422, [
                'success' => false,
                'message' => 'Invalid value for ' . $field . '.'
            ]);
        }

        if ($field === 'password' && $table === 'admins') {
            if ($value !== '') {
                if (!is_string($value) || strlen($value) < 12) {
                    adminPanelRespond(422, [
                        'success' => false,
                        'message' => 'Admin passwords must be at least 12 characters.'
                    ]);
                }
                if ($value === 'ChangeMe123!') {
                    adminPanelRespond(422, [
                        'success' => false,
                        'message' => 'The seeded default password cannot be used for an admin account.'
                    ]);
                }
                $normalized['password_hash'] = password_hash(
                    $value,
                    PASSWORD_DEFAULT
                );
            }
            continue;
        }

        $value = $value === null ? '' : (string) $value;
        $type = $types[$field] ?? '';

        if (str_contains($type, 'INT')) {
            if ($value === '' || !preg_match('/\A-?\d+\z/', $value)) {
                adminPanelRespond(422, [
                    'success' => false,
                    'message' => $field . ' must be a whole number.'
                ]);
            }
            $integerValue = (int) $value;
            if (
                in_array($field, ['is_published', 'is_main'], true) &&
                !in_array($integerValue, [0, 1], true)
            ) {
                adminPanelRespond(422, [
                    'success' => false,
                    'message' => $field . ' must be either 0 or 1.'
                ]);
            }
            $normalized[$field] = $integerValue;
            continue;
        }

        if ($table === 'assistant_fallback_answers' && $field === 'keywords_json') {
            try {
                $keywords = json_decode($value, true, 16, JSON_THROW_ON_ERROR);
            } catch (JsonException $exception) {
                adminPanelRespond(422, [
                    'success' => false,
                    'message' => 'Keywords must be a valid JSON array of strings.'
                ]);
            }

            if (
                !is_array($keywords) ||
                !$keywords ||
                array_values($keywords) !== $keywords
            ) {
                adminPanelRespond(422, [
                    'success' => false,
                    'message' => 'Keywords must be a non-empty JSON array of strings.'
                ]);
            }

            foreach ($keywords as $keyword) {
                if (!is_string($keyword) || trim($keyword) === '') {
                    adminPanelRespond(422, [
                        'success' => false,
                        'message' => 'Each keyword must be a non-empty string.'
                    ]);
                }
            }
        }

        $normalized[$field] = $value;
    }

    return $normalized;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    if (($_GET['action'] ?? 'session') === 'session') {
        $authenticated = !empty($_SESSION['admin_id']);
        $lastActivity = (int) ($_SESSION['admin_panel_last_activity'] ?? 0);

        if (
            $authenticated &&
            ($lastActivity === 0 || time() - $lastActivity > 1800)
        ) {
            adminPanelClearAuthentication();
            session_regenerate_id(true);
            $authenticated = false;
        }

        if ($authenticated) {
            $statement = db()->prepare(
                'SELECT username FROM admins WHERE id = ? LIMIT 1'
            );
            $statement->execute([(int) $_SESSION['admin_id']]);
            $username = $statement->fetchColumn();
            if ($username === false) {
                adminPanelClearAuthentication();
                session_regenerate_id(true);
                $authenticated = false;
            } else {
                $_SESSION['admin_username'] = (string) $username;
            }
        }

        if (empty($_SESSION['admin_panel_csrf'])) {
            $_SESSION['admin_panel_csrf'] = bin2hex(random_bytes(32));
        }

        adminPanelRespond(200, [
            'success' => true,
            'authenticated' => $authenticated,
            'password_change_required' =>
                !empty($_SESSION['admin_password_change_required']),
            'csrf_token' => $_SESSION['admin_panel_csrf'],
            'username' => $_SESSION['admin_username'] ?? ''
        ]);
    }

    $request = $_GET;
    $request['csrf_token'] = $_SESSION['admin_panel_csrf'];
} elseif ($method === 'POST') {
    $rawRequest = file_get_contents('php://input');
    if ($rawRequest === false || strlen($rawRequest) > 1048576) {
        adminPanelRespond(413, [
            'success' => false,
            'message' => 'Request is too large.'
        ]);
    }

    try {
        $request = json_decode($rawRequest, true, 64, JSON_THROW_ON_ERROR);
    } catch (JsonException $exception) {
        adminPanelRespond(400, [
            'success' => false,
            'message' => 'Invalid request data.'
        ]);
    }

    if (!is_array($request)) {
        adminPanelRespond(400, [
            'success' => false,
            'message' => 'Invalid request data.'
        ]);
    }

    adminPanelRequireCsrf($request);
} else {
    header('Allow: GET, POST');
    adminPanelRespond(405, [
        'success' => false,
        'message' => 'Method not allowed.'
    ]);
}
$action = $request['action'] ?? '';
if (!is_string($action)) {
    adminPanelRespond(400, [
        'success' => false,
        'message' => 'Invalid action.'
    ]);
}
if ($method === 'GET' && !in_array($action, ['list', 'overview'], true)) {
    adminPanelRespond(405, [
        'success' => false,
        'message' => 'This operation requires POST.'
    ]);
}

if ($action === 'login') {
    $attempts = $_SESSION['admin_panel_login_attempts'] ?? [
        'count' => 0,
        'started_at' => time()
    ];
    if (
        !is_array($attempts) ||
        time() - (int) ($attempts['started_at'] ?? 0) > 900
    ) {
        $attempts = ['count' => 0, 'started_at' => time()];
    }
    if (
        (int) ($attempts['count'] ?? 0) >= 8
        || !markosRateLimitHit(db(), 'admin-login', 8, 900, false)
    ) {
        adminPanelRespond(429, [
            'success' => false,
            'message' => 'Too many sign-in attempts. Wait 15 minutes and try again.'
        ]);
    }

    $username = $request['username'] ?? '';
    $password = $request['password'] ?? '';
    $username = is_string($username) ? trim($username) : '';
    $password = is_string($password) ? $password : '';
    $statement = db()->prepare(
        'SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1'
    );
    $statement->execute([$username]);
    $admin = $statement->fetch(PDO::FETCH_ASSOC);

    if (
        !$admin ||
        !password_verify($password, (string) $admin['password_hash'])
    ) {
        $attempts['count'] = (int) ($attempts['count'] ?? 0) + 1;
        $_SESSION['admin_panel_login_attempts'] = $attempts;
        markosRateLimitHit(db(), 'admin-login', 8, 900);
        adminPanelRespond(401, [
            'success' => false,
            'message' => 'Username or password is incorrect.'
        ]);
    }

    // The seeded password is public knowledge, so it only works on this computer.
    if (
        password_verify('ChangeMe123!', (string) $admin['password_hash'])
        && !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
    ) {
        adminPanelRespond(403, [
            'success' => false,
            'message' => 'Change the default admin password from the server itself before signing in remotely.'
        ]);
    }

    session_regenerate_id(true);
    unset($_SESSION['admin_panel_login_attempts']);
    $_SESSION['admin_id'] = (int) $admin['id'];
    $_SESSION['admin_username'] = (string) $admin['username'];
    $_SESSION['admin_panel_last_activity'] = time();
    $_SESSION['admin_password_change_required'] = password_verify(
        'ChangeMe123!',
        (string) $admin['password_hash']
    );
    $_SESSION['admin_panel_csrf'] = bin2hex(random_bytes(32));

    adminPanelRespond(200, [
        'success' => true,
        'authenticated' => true,
        'password_change_required' =>
            $_SESSION['admin_password_change_required'],
        'csrf_token' => $_SESSION['admin_panel_csrf'],
        'username' => $_SESSION['admin_username']
    ]);
}

if ($action === 'change_initial_password') {
    adminPanelRequireLogin();
    if (empty($_SESSION['admin_password_change_required'])) {
        adminPanelRespond(409, [
            'success' => false,
            'message' => 'A password change is not required.'
        ]);
    }

    $currentPassword = $request['current_password'] ?? '';
    $newPassword = $request['new_password'] ?? '';
    $currentPassword = is_string($currentPassword) ? $currentPassword : '';
    $newPassword = is_string($newPassword) ? $newPassword : '';
    if (strlen($newPassword) < 12) {
        adminPanelRespond(422, [
            'success' => false,
            'message' => 'Use a new password with at least 12 characters.'
        ]);
    }

    $statement = db()->prepare(
        'SELECT password_hash FROM admins WHERE id = ? LIMIT 1'
    );
    $statement->execute([(int) $_SESSION['admin_id']]);
    $currentHash = $statement->fetchColumn();

    if (
        $currentHash === false ||
        !password_verify($currentPassword, (string) $currentHash)
    ) {
        adminPanelRespond(401, [
            'success' => false,
            'message' => 'The current password is incorrect.'
        ]);
    }

    if (password_verify($newPassword, (string) $currentHash)) {
        adminPanelRespond(422, [
            'success' => false,
            'message' => 'Choose a password different from the current password.'
        ]);
    }

    $update = db()->prepare(
        'UPDATE admins SET password_hash = ? WHERE id = ?'
    );
    $update->execute([
        password_hash($newPassword, PASSWORD_DEFAULT),
        (int) $_SESSION['admin_id']
    ]);
    $_SESSION['admin_password_change_required'] = false;
    $_SESSION['admin_panel_csrf'] = bin2hex(random_bytes(32));

    adminPanelRespond(200, [
        'success' => true,
        'password_change_required' => false,
        'csrf_token' => $_SESSION['admin_panel_csrf'],
        'message' => 'Password updated. Admin panel access is now enabled.'
    ]);
}

if ($action === 'logout') {
    adminPanelRequireLogin();
    unset(
        $_SESSION['admin_id'],
        $_SESSION['admin_username'],
        $_SESSION['admin_password_change_required'],
        $_SESSION['admin_panel_last_activity']
    );
    session_regenerate_id(true);
    $_SESSION['admin_panel_csrf'] = bin2hex(random_bytes(32));

    adminPanelRespond(200, [
        'success' => true,
        'authenticated' => false,
        'csrf_token' => $_SESSION['admin_panel_csrf'],
        'message' => 'Signed out.'
    ]);
}

adminPanelRequireLogin();
adminPanelRequireRotationComplete();
$pdo = db();
$tables = adminPanelTables();

if ($action === 'overview') {
    $counts = [];
    foreach ($tables as $table => $definition) {
        $counts[$table] = (int) $pdo->query(
            'SELECT COUNT(*) FROM ' . adminPanelQuoteIdentifier($table)
        )->fetchColumn();
    }
    $counts['unique_visitors'] = (int) $pdo->query(
        "SELECT COUNT(DISTINCT NULLIF(ip_address, '')) FROM visitor_events"
    )->fetchColumn();
    adminPanelRespond(200, ['success' => true, 'counts' => $counts]);
}

$table = $request['table'] ?? '';
if (!is_string($table) || !isset($tables[$table])) {
    adminPanelRespond(400, [
        'success' => false,
        'message' => 'Unknown admin section.'
    ]);
}

$definition = $tables[$table];
$quotedTable = adminPanelQuoteIdentifier($table);
$quotedPrimary = adminPanelQuoteIdentifier($definition['primary']);

if (
    !empty($definition['read_only']) &&
    in_array($action, ['create', 'update', 'delete'], true)
) {
    adminPanelRespond(405, [
        'success' => false,
        'message' => 'This section is read-only.'
    ]);
}

try {
    if ($action === 'list') {
        $pageValue = $request['page'] ?? 1;
        $searchValue = $request['search'] ?? '';
        $page = max(1, is_scalar($pageValue) ? (int) $pageValue : 1);
        $search = is_string($searchValue) ? trim($searchValue) : '';
        $pageSize = 25;
        $where = '';
        $parameters = [];

        if ($search !== '') {
            $searchable = array_values(array_filter(
                $definition['read'],
                static function (string $column) use ($definition): bool {
                    return $column !== $definition['primary']
                        && $column !== 'password_hash';
                }
            ));
            $clauses = [];
            foreach ($searchable as $column) {
                $clauses[] = 'CAST(' . adminPanelQuoteIdentifier($column)
                    . ' AS TEXT) LIKE ?';
                $parameters[] = '%' . $search . '%';
            }
            if ($clauses) {
                $where = ' WHERE (' . implode(' OR ', $clauses) . ')';
            }
        }

        $countQuery = $pdo->prepare(
            'SELECT COUNT(*) FROM ' . $quotedTable . $where
        );
        $countQuery->execute($parameters);
        $total = (int) $countQuery->fetchColumn();
        $offset = ($page - 1) * $pageSize;
        $orderColumn = $definition['order_by'] ?? $definition['primary'];
        $orderDirection = $definition['order_direction'] ?? 'ASC';
        if (!in_array($orderDirection, ['ASC', 'DESC'], true)) {
            $orderDirection = 'ASC';
        }
        $orderExpression = adminPanelQuoteIdentifier($orderColumn);
        if ($table === 'visitor_events') {
            $orderExpression = 'datetime(' . $orderExpression . ')';
        }
        $selectColumns = implode(
            ', ',
            array_map('adminPanelQuoteIdentifier', $definition['read'])
        );
        $query = $pdo->prepare(
            'SELECT ' . $selectColumns . ' FROM ' . $quotedTable .
            $where . ' ORDER BY ' .
            $orderExpression . ' ' . $orderDirection .
            ' LIMIT ? OFFSET ?'
        );
        $query->execute([...$parameters, $pageSize, $offset]);
        $rows = $query->fetchAll(PDO::FETCH_ASSOC);
        if ($table === 'visitor_events') {
            $utc = new DateTimeZone('UTC');
            $manila = new DateTimeZone('Asia/Manila');
            foreach ($rows as $index => $row) {
                $createdAt = $row['created_at'] ?? null;
                if (is_string($createdAt) && $createdAt !== '') {
                    $rows[$index]['created_at'] = (new DateTimeImmutable(
                        $createdAt,
                        $utc
                    ))->setTimezone($manila)->format('Y-m-d H:i:s');
                }
            }
        }
        $schema = $pdo->query(
            'PRAGMA table_info(' . adminPanelQuoteIdentifier($table) . ')'
        )->fetchAll(PDO::FETCH_ASSOC);
        $fieldSchema = [];
        foreach ($schema as $column) {
            $name = (string) $column['name'];
            if (in_array($name, $definition['columns'], true)) {
                $fieldSchema[$name] = [
                    'type' => (string) $column['type'],
                    'required' => $name === $definition['primary']
                        || (bool) $column['notnull']
                        && $column['dflt_value'] === null
                ];
            }
        }
        if ($table === 'admins') {
            $fieldSchema['password'] = [
                'type' => 'PASSWORD',
                'required' => $action === 'create'
            ];
        }

        adminPanelRespond(200, [
            'success' => true,
            'table' => $table,
            'label' => $definition['label'],
            'primary' => $definition['primary'],
            'columns' => $definition['read'],
            'editable_columns' => $definition['columns'],
            'read_only' => !empty($definition['read_only']),
            'field_schema' => $fieldSchema,
            'rows' => $rows,
            'total' => $total,
            'page' => $page,
            'page_size' => $pageSize
        ]);
    }

    if ($action === 'create' || $action === 'update') {
        $fields = $request['record'] ?? null;
        if (!is_array($fields)) {
            adminPanelRespond(422, [
                'success' => false,
                'message' => 'Record fields are required.'
            ]);
        }

        $values = adminPanelNormalizeRecord(
            $pdo,
            $table,
            $fields,
            $definition['columns']
        );
        if (!$values || $table === 'admins' && !isset($values['username'])) {
            adminPanelRespond(422, [
                'success' => false,
                'message' => 'Required record fields are missing.'
            ]);
        }
        if ($table === 'admins' && $action === 'create' && empty($values['password_hash'])) {
            adminPanelRespond(422, [
                'success' => false,
                'message' => 'Set a password for the new admin account.'
            ]);
        }

        if ($action === 'create') {
            $columns = array_keys($values);
            $sql = 'INSERT INTO ' . $quotedTable . ' ('
                . implode(', ', array_map('adminPanelQuoteIdentifier', $columns))
                . ') VALUES (' . implode(', ', array_fill(0, count($columns), '?'))
                . ')';
            $statement = $pdo->prepare($sql);
            $statement->execute(array_values($values));
        } else {
            $id = $request['id'] ?? null;
            if (!is_scalar($id) || (string) $id === '') {
                adminPanelRespond(422, [
                    'success' => false,
                    'message' => 'A record identifier is required.'
                ]);
            }

            if ($table === 'admins' && isset($values['password_hash'])) {
                $target = $pdo->prepare(
                    'SELECT id FROM admins WHERE ' . $quotedPrimary . ' = ?'
                );
                $target->execute([$id]);
                $targetId = $target->fetchColumn();
                if ((int) $targetId === (int) $_SESSION['admin_id']) {
                    $_SESSION['admin_password_change_required'] = false;
                }
            }

            $sets = [];
            foreach (array_keys($values) as $column) {
                $sets[] = adminPanelQuoteIdentifier($column) . ' = ?';
            }
            $statement = $pdo->prepare(
                'UPDATE ' . $quotedTable . ' SET ' . implode(', ', $sets) .
                ' WHERE ' . $quotedPrimary . ' = ?'
            );
            $statement->execute([...array_values($values), $id]);
        }

        adminPanelRespond(200, [
            'success' => true,
            'message' => $action === 'create' ? 'Record created.' : 'Record updated.'
        ]);
    }

    if ($action === 'delete') {
        $id = $request['id'] ?? null;
        if (!is_scalar($id) || (string) $id === '') {
            adminPanelRespond(422, [
                'success' => false,
                'message' => 'A record identifier is required.'
            ]);
        }

        if ($table === 'admins') {
            $target = $pdo->prepare(
                'SELECT id FROM admins WHERE ' . $quotedPrimary . ' = ?'
            );
            $target->execute([$id]);
            $targetId = $target->fetchColumn();
            $adminCount = (int) $pdo->query(
                'SELECT COUNT(*) FROM admins'
            )->fetchColumn();

            if (
                $targetId === false ||
                (int) $targetId === (int) $_SESSION['admin_id'] ||
                $adminCount <= 1
            ) {
                adminPanelRespond(409, [
                    'success' => false,
                    'message' => 'Cannot remove the current or last admin account.'
                ]);
            }
        }

        $statement = $pdo->prepare(
            'DELETE FROM ' . $quotedTable . ' WHERE ' .
            $quotedPrimary . ' = ?'
        );
        $statement->execute([$id]);

        adminPanelRespond(200, [
            'success' => true,
            'message' => 'Record deleted.'
        ]);
    }
} catch (PDOException $exception) {
    error_log(
        '[MARKOS ADMIN] Database operation failed (' .
        get_class($exception) . ').'
    );
    adminPanelRespond(409, [
        'success' => false,
        'message' => 'The database rejected this change. Check required fields and unique values.'
    ]);
}

adminPanelRespond(400, [
    'success' => false,
    'message' => 'Unsupported admin operation.'
]);
