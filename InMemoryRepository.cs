using ProjectBrowser.Models;
using System.Text.Json;
namespace ProjectBrowser.Data;
public class InMemoryRepository
{
    private readonly List<Project> _projects = new();
    private readonly List<Feedback> _feedbacks = new();
    private readonly string _feedbackFile;
    private readonly object _lock = new();
    private int _nextFeedbackId = 1;
    public InMemoryRepository(string feedbackFile)
    {
        _feedbackFile = feedbackFile;
        Directory.CreateDirectory(Path.GetDirectoryName(_feedbackFile) ??
        "data");
        SeedProjects();
        LoadFeedbackFromFile();
    }
    private void SeedProjects()
    {
        _projects.AddRange(new[] {
 new Project { Id = 1, Title = "First Review",
 ShortDescription = "A small .", Tags = new[]
 {"Firt One",""}, Link = "https://example.com/lib"}, // demo data
 new Project { Id = 2, Title = "Second Review",
 ShortDescription = "Hello.", Tags = new[]
 {"second","One"}, Link = "https://example.com/portfolio"},// demo data
 new Project { Id = 3, Title = "Third One", ShortDescription =
 "Prototype chat app with ML features.", Tags = new[] {"Third","One"}, Link ="https://example.com/portfolio"} //Demo Data
 });
    }
    private void LoadFeedbackFromFile()
    {
        lock (_lock)
        {
            if (!File.Exists(_feedbackFile)) return;
            try
            {
                var json = File.ReadAllText(_feedbackFile);
                var arr = JsonSerializer.Deserialize<List<Feedback>>(json);
                if (arr != null)
                {
                    _feedbacks.AddRange(arr);
                    if (_feedbacks.Any()) _nextFeedbackId = _feedbacks.Max(f =>
                    f.Id) + 1;
                    // attach feedbacks to projects
                    foreach (var f in _feedbacks)
                    {
                        var p = _projects.FirstOrDefault(x => x.Id ==
                        f.ProjectId);
                    }
                }
            }
            catch { /* ignore corrupt file for demo purposes */ }
        }
    }
    private void PersistFeedbackToFile()
    {
        lock (_lock)
        {
            var json = JsonSerializer.Serialize(_feedbacks, new
            JsonSerializerOptions
            { WriteIndented = true });
            File.WriteAllText(_feedbackFile, json);
        }
    }
    public IEnumerable<Project> GetProjects() => _projects;
    public Project? GetProject(int id) => _projects.FirstOrDefault(p => p.Id ==
    id);
    public Feedback? AddFeedback(int projectId, string name, string comment)
    {
        lock (_lock)
        {
            var project = GetProject(projectId);
            if (project == null) return null;
            var fb = new Feedback
            {
                Id = _nextFeedbackId++,
                ProjectId =
            projectId,
                Name = name,
                Comment = comment,
                CreatedAt = DateTime.UtcNow
            };
            _feedbacks.Add(fb);
            project.Feedbacks.Add(fb);
            PersistFeedbackToFile();
            return fb;
        }
    }
}