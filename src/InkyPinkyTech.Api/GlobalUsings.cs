global using System.Security.Claims;
global using System.Security.Cryptography;
global using System.Text;
global using System.Text.Encodings.Web;
global using System.Text.Json;
global using System.Text.Json.Serialization;
global using System.Threading.RateLimiting;

global using Asp.Versioning;

global using InkyPinkyTech.ServiceDefaults;
global using InkyPinkyTech.SharedKernel.Abstractions;
global using InkyPinkyTech.SharedKernel.Constants;
global using InkyPinkyTech.SharedKernel.Operations;
global using InkyPinkyTech.SharedKernel.Security;

global using Microsoft.AspNetCore.Authentication;
global using Microsoft.AspNetCore.Authorization;
global using Microsoft.AspNetCore.Diagnostics;
global using Microsoft.AspNetCore.Mvc;
global using Microsoft.Extensions.Caching.Distributed;
global using Microsoft.Extensions.Options;

global using RedisRateLimiting;

global using Scalar.AspNetCore;

global using StackExchange.Redis;
