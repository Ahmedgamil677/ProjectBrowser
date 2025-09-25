
using ProjectBrowser.Models;

public class Project
{
    public int Id { get; set; }
    public string ?Title { get; set; }
    public string ?ShortDescription { get; set; }
    public string[] ?Tags { get; set; }
    public string? Link { get; set; }
    public List<Feedback> Feedbacks { get; set; } = new List<Feedback>();
}