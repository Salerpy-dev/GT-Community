type QueryFn = (sql: string, ...args: unknown[]) => D1PreparedStatement

const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private,no-store' } })
const fail = (status = 400, message?: string) =>
  reply(message ? { error: true, message } : { error: true }, status)

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function addDays(dayStr: string, offset: number): string {
  const ms = Date.parse(dayStr + 'T00:00:00Z')
  if (!Number.isFinite(ms)) return dayStr
  return new Date(ms + offset * 86400000).toISOString().slice(0, 10)
}

export function computeCheckinPoints(doneCount: number, totalTasks: number): number {
  if (doneCount <= 0 || totalTasks <= 0) return 0
  const base = doneCount * 10
  const fullBonus = doneCount === totalTasks ? 20 : 0
  return base + fullBonus
}

export function computeMaxStreak(fullDays: string[]): number {
  if (!fullDays.length) return 0
  const sorted = [...new Set(fullDays)].sort()
  let best = 1
  let cur = 1
  for (let i = 1; i < sorted.length; i++) {
    if (addDays(sorted[i - 1], 1) === sorted[i]) {
      cur++
      if (cur > best) best = cur
    } else {
      cur = 1
    }
  }
  return best
}

function makeInviteCode(): string {
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, b => CODE_CHARS[b % CODE_CHARS.length]).join('')
}

export async function groupAction(
  query: QueryFn,
  action: string,
  body: Record<string, unknown>,
  uid: string,
  today: string
): Promise<Response> {
  const now = new Date().toISOString()

  if (action === 'groupList') {
    const rows = await query(
      `SELECT g.id, g.name, g.invite_code AS inviteCode, gm.role,
        (SELECT count(*) FROM group_members m WHERE m.group_id = g.id) AS memberCount,
        (SELECT c.id FROM group_challenges c WHERE c.group_id = g.id ORDER BY c.created DESC LIMIT 1) AS activeChallengeId,
        (SELECT c.title FROM group_challenges c WHERE c.group_id = g.id ORDER BY c.created DESC LIMIT 1) AS activeChallengeTitle,
        (SELECT c.start_day FROM group_challenges c WHERE c.group_id = g.id ORDER BY c.created DESC LIMIT 1) AS activeStartDay,
        (SELECT c.days FROM group_challenges c WHERE c.group_id = g.id ORDER BY c.created DESC LIMIT 1) AS activeDays
      FROM group_members gm
      JOIN groups g ON g.id = gm.group_id
      WHERE gm.uid = ?
      ORDER BY gm.joined DESC`,
      uid
    ).all()
    return reply({ groups: rows.results })
  }

  if (action === 'groupCreate') {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name || name.length > 60) return fail(400, 'กรุณาใส่ชื่อกลุ่มไม่เกิน 60 ตัวอักษร')
    const id = crypto.randomUUID()
    let code = makeInviteCode()
    for (let i = 0; i < 4; i++) {
      const clash = await query('SELECT id FROM groups WHERE invite_code=?', code).first<{ id: string }>()
      if (!clash) break
      code = makeInviteCode()
    }
    await query('INSERT INTO groups(id,name,owner_uid,invite_code,created) VALUES(?,?,?,?,?)', id, name, uid, code, now).run()
    await query("INSERT INTO group_members(group_id,uid,role,joined) VALUES(?,?,'owner',?)", id, uid, now).run()
    return reply({ ok: true, id, name, inviteCode: code })
  }

  if (action === 'groupJoin') {
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : ''
    if (!/^[A-Z0-9]{4,12}$/.test(code)) return fail(400, 'โค้ดกลุ่มไม่ถูกต้อง')
    const g = await query('SELECT id, name FROM groups WHERE invite_code=?', code).first<{ id: string; name: string }>()
    if (!g) return fail(404, 'ไม่พบกลุ่มจากโค้ดนี้')
    await query("INSERT OR IGNORE INTO group_members(group_id,uid,role,joined) VALUES(?,?,'member',?)", g.id, uid, now).run()
    return reply({ ok: true, id: g.id, name: g.name })
  }

  if (action === 'groupLeave') {
    const groupId = typeof body.groupId === 'string' ? body.groupId : ''
    if (!groupId) return fail()
    const membership = await query('SELECT role FROM group_members WHERE group_id=? AND uid=?', groupId, uid).first<{ role: string }>()
    if (!membership) return fail(403)
    const countRow = await query('SELECT count(*) AS n FROM group_members WHERE group_id=?', groupId).first<{ n: number }>()
    if ((countRow?.n || 0) <= 1) {
      await query('DELETE FROM groups WHERE id=?', groupId).run()
      return reply({ ok: true, deleted: true })
    }
    await query('DELETE FROM group_members WHERE group_id=? AND uid=?', groupId, uid).run()
    if (membership.role === 'owner') {
      const nextOwner = await query('SELECT uid FROM group_members WHERE group_id=? ORDER BY joined ASC LIMIT 1', groupId).first<{ uid: string }>()
      if (nextOwner) {
        await query("UPDATE group_members SET role='owner' WHERE group_id=? AND uid=?", groupId, nextOwner.uid).run()
        await query('UPDATE groups SET owner_uid=? WHERE id=?', nextOwner.uid, groupId).run()
      }
    }
    return reply({ ok: true })
  }

  if (action === 'groupDetail') {
    const groupId = typeof body.groupId === 'string' ? body.groupId : ''
    if (!groupId) return fail()
    const membership = await query('SELECT role FROM group_members WHERE group_id=? AND uid=?', groupId, uid).first<{ role: string }>()
    if (!membership) return fail(403)
    const group = await query('SELECT id, name, owner_uid AS ownerUid, invite_code AS inviteCode, created FROM groups WHERE id=?', groupId).first<{
      id: string; name: string; ownerUid: string; inviteCode: string; created: string
    }>()
    if (!group) return fail(404)

    const membersRes = await query(
      `SELECT gm.uid, gm.role, gm.joined, m.nickname
       FROM group_members gm
       JOIN members m ON m.uid = gm.uid
       WHERE gm.group_id = ? AND m.status = 'active'
       ORDER BY gm.role DESC, gm.joined ASC`,
      groupId
    ).all<{ uid: string; role: string; joined: string; nickname: string }>()

    const challengesRes = await query(
      `SELECT id, title, start_day AS startDay, days, tasks_json AS tasksJson, created_by AS createdBy, created
       FROM group_challenges
       WHERE group_id = ?
       ORDER BY created DESC`,
      groupId
    ).all<{ id: string; title: string; startDay: string; days: number; tasksJson: string; createdBy: string; created: string }>()

    const challenges = challengesRes.results.map(c => ({
      id: c.id,
      title: c.title,
      startDay: c.startDay,
      endDay: addDays(c.startDay, c.days - 1),
      days: c.days,
      tasks: JSON.parse(c.tasksJson) as string[],
      created: c.created
    }))

    const selectedId = typeof body.challengeId === 'string' && challenges.some(c => c.id === body.challengeId)
      ? body.challengeId
      : challenges[0]?.id || ''
    const selected = challenges.find(c => c.id === selectedId) || null

    let leaderboard: Array<{ uid: string; nickname: string; totalPoints: number; fullDays: number; streak: number; mine: boolean }> = []
    let myDoneToday: number[] = []

    if (selected) {
      const checkinsRes = await query(
        `SELECT uid, day, done_json AS doneJson, points
         FROM challenge_checkins
         WHERE challenge_id = ?`,
        selected.id
      ).all<{ uid: string; day: string; doneJson: string; points: number }>()

      const byUser = new Map<string, { points: number; fullDays: string[] }>()
      for (const m of membersRes.results) byUser.set(m.uid, { points: 0, fullDays: [] })

      for (const row of checkinsRes.results) {
        const done = JSON.parse(row.doneJson) as number[]
        if (row.uid === uid && row.day === today) myDoneToday = done
        const entry = byUser.get(row.uid)
        if (!entry) continue
        entry.points += row.points
        if (done.length >= selected.tasks.length && selected.tasks.length > 0) entry.fullDays.push(row.day)
      }

      leaderboard = membersRes.results.map(m => {
        const stats = byUser.get(m.uid) || { points: 0, fullDays: [] }
        const streak = computeMaxStreak(stats.fullDays)
        const totalPoints = stats.points + streak * 5
        return {
          uid: m.uid,
          nickname: m.nickname,
          totalPoints,
          fullDays: stats.fullDays.length,
          streak,
          mine: m.uid === uid
        }
      }).sort((a, b) => b.totalPoints - a.totalPoints || b.fullDays - a.fullDays || a.nickname.localeCompare(b.nickname))
    }

    return reply({
      group: { ...group, myRole: membership.role },
      members: membersRes.results,
      challenges,
      selectedChallenge: selected,
      myDoneToday,
      leaderboard,
      today
    })
  }

  if (action === 'groupChallengeCreate') {
    const groupId = typeof body.groupId === 'string' ? body.groupId : ''
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const startDay = typeof body.startDay === 'string' && /^\d{4}-\d\d-\d\d$/.test(body.startDay) ? body.startDay : today
    const days = Number(body.days)
    const tasks = Array.isArray(body.tasks)
      ? body.tasks.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map(t => t.trim().slice(0, 80)).slice(0, 5)
      : []

    if (!groupId || !title || title.length > 80 || !Number.isInteger(days) || days < 1 || days > 90 || !tasks.length) {
      return fail(400, 'กรุณาตรวจสอบข้อมูลชาเลนจ์')
    }
    const membership = await query('SELECT role FROM group_members WHERE group_id=? AND uid=?', groupId, uid).first<{ role: string }>()
    if (membership?.role !== 'owner') return fail(403, 'เฉพาะหัวหน้ากลุ่มเท่านั้นที่สร้างชาเลนจ์ได้')

    const id = crypto.randomUUID()
    await query(
      'INSERT INTO group_challenges(id,group_id,title,start_day,days,tasks_json,created_by,created) VALUES(?,?,?,?,?,?,?,?)',
      id, groupId, title, startDay, days, JSON.stringify(tasks), uid, now
    ).run()
    return reply({ ok: true, id })
  }

  if (action === 'groupChallengeCheckin') {
    const challengeId = typeof body.challengeId === 'string' ? body.challengeId : ''
    const doneRaw = Array.isArray(body.done) ? body.done : []
    if (!challengeId) return fail()

    const ch = await query(
      `SELECT c.id, c.group_id AS groupId, c.start_day AS startDay, c.days, c.tasks_json AS tasksJson
       FROM group_challenges c
       JOIN group_members gm ON gm.group_id = c.group_id
       WHERE c.id = ? AND gm.uid = ?`,
      challengeId, uid
    ).first<{ id: string; groupId: string; startDay: string; days: number; tasksJson: string }>()
    if (!ch) return fail(403)

    const endDay = addDays(ch.startDay, ch.days - 1)
    if (today < ch.startDay || today > endDay) return fail(409, 'ชาเลนจ์นี้ไม่อยู่ในช่วงเวลาที่เช็กอินได้')

    const tasks = JSON.parse(ch.tasksJson) as string[]
    const done = [...new Set(doneRaw.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < tasks.length))].sort((a, b) => a - b)
    const points = computeCheckinPoints(done.length, tasks.length)

    await query(
      `INSERT INTO challenge_checkins(challenge_id,uid,day,done_json,points,updated)
       VALUES(?,?,?,?,?,?)
       ON CONFLICT(challenge_id,uid,day) DO UPDATE SET done_json=excluded.done_json, points=excluded.points, updated=excluded.updated`,
      challengeId, uid, today, JSON.stringify(done), points, now
    ).run()

    return reply({ ok: true, done, points })
  }

  return fail(400)
}
