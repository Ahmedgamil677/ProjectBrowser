using Microsoft.AspNetCore.Http.Json;
using ProjectBrowser.Data;
using System.Text.Json;
var builder = WebApplication.CreateBuilder(args);
builder.Services.Configure<JsonOptions>(opts =>
{
    opts.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
});
builder.Services.AddCors();
// Add repository as singleton
var repo = new InMemoryRepository("data/feedback.json");
var app = builder.Build();
// Ensure static files served from wwwroot
app.UseDefaultFiles();
app.UseStaticFiles();
// Simple CORS for dev convenience (if you open index.html separately)
app.UseCors(policy =>
policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
// API: get projects
app.MapGet("/api/projects", () => Results.Ok(repo.GetProjects()));
// API: get single project + its feedback
app.MapGet("/api/projects/{id:int}", (int id) =>
{
    var p = repo.GetProject(id);
    return p is null ? Results.NotFound() : Results.Ok(p);
});
// API: post feedback

app.MapPost("/api/feedback", async (FeedbackCreateDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Comment) || dto.ProjectId <= 0)
        return Results.BadRequest(new { error = "Invalid feedback payload." });
    var fb = repo.AddFeedback(dto.ProjectId, dto.Name ?? "Anonymous",
    dto.Comment);
    if (fb is null) return Results.NotFound(new
    {
        error = "Project not found."
    });
    return Results.Created($"/api/feedback/{fb.Id}", fb);
});
app.Run();
// DTOs declared after top-level for simplicity
public record FeedbackCreateDto(int ProjectId, string? Name, string Comment) { }