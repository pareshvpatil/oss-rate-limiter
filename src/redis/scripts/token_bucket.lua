local key = KEYS[1]
local burst_key = KEYS[2]
local rate = tonumber(ARGV[1])
local capacity = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local requested = tonumber(ARGV[4] or 1)
local burst_limit = tonumber(ARGV[5])

redis.log(redis.LOG_NOTICE, 'TB [' .. key .. '] rate=' .. rate .. ', cap=' .. capacity .. ', burst=' .. burst_limit .. ', now=' .. now .. ', req=' .. requested)

local bucket = redis.call('HMGET', key, 'tokens', 'last_refill_ts')
local tokens = tonumber(bucket[1])
local last_refill_ts = tonumber(bucket[2])

local elapsed = 0
local refill = 0
local burst_used = 0

if tokens == nil then
  tokens = capacity
  last_refill_ts = now
  redis.log(redis.LOG_NOTICE, 'TB [' .. key .. '] NEW bucket, tokens=' .. tokens)
else
  elapsed = math.max(0, now - last_refill_ts)
  refill = elapsed * rate
  tokens = math.min(capacity, tokens + refill)
  redis.log(redis.LOG_NOTICE, 'TB [' .. key .. '] before refill, elapsed=' .. elapsed .. 's, refill=' .. refill .. ', after=' .. tokens)
end

local allowed = 0
local consumed = capacity - tokens

-- Check if tenant has normal capacity
if tokens >= requested then
  tokens = tokens - requested
  allowed = 1
  last_refill_ts = now
  consumed = capacity - tokens
  redis.log(redis.LOG_NOTICE, 'TB [' .. key .. '] ALLOWED via normal capacity, consumed=' .. consumed .. ', remaining=' .. tokens)
else
  -- Check if burst is available
  local burst_cooldown = redis.call('EXISTS', burst_key)

  if burst_cooldown == 0 then
    -- Burst is available, check if burst limit allows this request
    local total_available = tokens + (burst_limit - capacity)

    if total_available >= requested then
      tokens = tokens - requested
      allowed = 1
      last_refill_ts = now
      consumed = capacity - tokens
      burst_used = 1

      -- Set burst cooldown key (6 hours = 21600 seconds)
      redis.call('SET', burst_key, '1', 'EX', 21600)
      redis.log(redis.LOG_NOTICE, 'TB [' .. key .. '] ALLOWED via BURST, consumed=' .. consumed .. ', remaining=' .. tokens .. ', burst_cooldown_set=6h')
    else
      redis.log(redis.LOG_NOTICE, 'TB [' .. key .. '] DENIED, tokens=' .. tokens .. ', burst_available=' .. total_available .. ', requested=' .. requested)
    end
  else
    redis.log(redis.LOG_NOTICE, 'TB [' .. key .. '] DENIED, burst on cooldown, tokens=' .. tokens .. ', requested=' .. requested)
  end
end

redis.call('HMSET', key, 'tokens', tokens, 'last_refill_ts', last_refill_ts)
redis.call('EXPIRE', key, 86400)

return {allowed, consumed, tokens, elapsed, burst_used}
