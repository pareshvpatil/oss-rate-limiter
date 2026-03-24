local key = KEYS[1]
local window = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local now = tonumber(ARGV[3])

local current_count = redis.call('GET', key)
if current_count == nil then
    redis.call('SET', key, 1, 'EX', window)
    return {1, 1}
end

current_count = tonumber(current_count)
if current_count >= limit then
    return {0, current_count}
end

local next_count = redis.call('INCR', key)
return {1, next_count}
